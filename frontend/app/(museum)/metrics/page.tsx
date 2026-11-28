"use client";
import { useEffect, useRef, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LabelList,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import { useResource } from "@/lib/useResource";
import ResourceState from "@/components/ResourceState";
type Metrics = {
  model_version: string;
  classes: string[];
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  confusion_matrix: number[][];
  roc: Record<string, { fpr: number[]; tpr: number[]; auc: number }>;
  train_count: number;
  test_count: number;
  created_at: string;
};
function Heatmap({ m }: { m: Metrics }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const max = Math.max(1, ...m.confusion_matrix.flat());
    const size = 320 / m.classes.length;
    m.confusion_matrix.forEach((row, i) =>
      row.forEach((v, j) => {
        const t = v / max;
        ctx.fillStyle =
          "rgb(" + [243 - 98 * t, 231 - 185 * t, 214 - 180 * t].join(",") + ")";
        ctx.fillRect(j * size, i * size, size - 2, size - 2);
        ctx.fillStyle = t > 0.52 ? "white" : "#201c18";
        ctx.textAlign = "center";
        ctx.font = "16px monospace";
        ctx.fillText(String(v), (j + 0.5) * size, (i + 0.55) * size);
      }),
    );
  }, [m]);
  return (
    <figure>
      <canvas
        ref={canvas}
        width="320"
        height="320"
        aria-label="Confusion matrix. Exact values and labels are available in the following table."
      />
      <figcaption>
        Rows are expert labels. Columns are predictions.
        <ol>
          {m.classes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
      </figcaption>
      <details>
        <summary>View labeled values</summary>
        <table>
          <thead>
            <tr>
              <th>Class</th>
              {m.classes.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {m.confusion_matrix.map((row, i) => (
              <tr key={i}>
                <th>{m.classes[i]}</th>
                {row.map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
export default function Metrics() {
  const resource = useResource<Metrics>("metrics"),
    [selected, setSelected] = useState("");
  const m = resource.data;
  const key = selected || m?.classes[0] || "",
    roc = m?.roc[key];
  return (
    <>
      <p className="kicker">Model performance</p>
      <h1>The evidence.</h1>
      {resource.error || !m ? (
        <ResourceState {...resource} />
      ) : (
        <>
          <p className="lead">
            {m.test_count.toLocaleString()} held-out observations ·{" "}
            {m.model_version}
          </p>
          <div className="graphs">
            <section>
              <h2>Confusion matrix</h2>
              <Heatmap m={m} />
            </section>
            <section>
              <h2>Classification scores</h2>
              <p>Accuracy and macro-averaged class metrics</p>
              <ResponsiveContainer width="100%" height={230}>
                <BarChart
                  layout="vertical"
                  margin={{ right: 48 }}
                  data={[
                    { name: "Accuracy", value: m.accuracy * 100 },
                    { name: "Precision", value: m.precision * 100 },
                    { name: "Recall", value: m.recall * 100 },
                    { name: "F1", value: m.f1 * 100 },
                  ]}
                >
                  <XAxis type="number" domain={[0, 100]} unit="%" />
                  <YAxis type="category" dataKey="name" width={75} />
                  <Tooltip formatter={(value) => Number(value).toFixed(2) + "%"} />
                  <Bar dataKey="value" fill="#a63825">
                    <LabelList
                      dataKey="value"
                      position="right"
                      fill="#201e1a"
                      fontSize={12}
                      formatter={(value) => Number(value).toFixed(2) + "%"}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </section>
            <section>
              <h2>ROC curve</h2>
              <label>
                Class
                <select
                  value={key}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {m.classes.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              {roc && (
                <>
                  <ResponsiveContainer width="100%" height={245}>
                    <LineChart
                      data={roc.fpr.map((f, i) => ({ f, t: roc.tpr[i] }))}
                    >
                      <CartesianGrid strokeDasharray="3 5" />
                      <XAxis type="number" dataKey="f" domain={[0, 1]} />
                      <YAxis type="number" domain={[0, 1]} />
                      <ReferenceLine
                        segment={[
                          { x: 0, y: 0 },
                          { x: 1, y: 1 },
                        ]}
                        stroke="#aaa"
                      />
                      <Tooltip />
                      <Line
                        dataKey="t"
                        stroke="#a63825"
                        dot={false}
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                  <small>
                    False positive rate (x) · True positive rate (y) · AUC{" "}
                    {roc.auc.toFixed(3)}
                  </small>
                </>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
