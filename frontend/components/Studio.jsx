"use client";
// The lab bench. Lab 5: state + events; Lab 7: custom hooks (useAnalysis, useLocalStorage); Lab 12: POST /predict.
import FocusDial from "./FocusDial";
import { useState } from "react";
import Link from "next/link";
import { classes, api } from "@/lib/client";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useLocalStorage } from "@/hooks/useLocalStorage";
export default function Studio({ specimens, initial }) {
  const [id, change] = useState(initial || specimens[0]?.id);
  const s = specimens.find((v) => v.id === id);
  const [focus, setFocus] = useState(100),
    [zoom, setZoom] = useState(1),
    [guess, setGuess] = useState(""),
    [note, setNote] = useState(""),
    [save, setSave] = useState(""),
    [comparison, compare] = useState(""),
    [position, split] = useState(50);
  const { result, busy, error, analyze, reset } = useAnalysis();
  // Remembers the last grain you looked at, even after closing the browser.
  const [lastId, setLastId] = useLocalStorage("ejecta_last_specimen", null);
  function select(next) {
    change(next);
    setLastId(next);
    setGuess("");
    reset();
    setNote("");
    setSave("");
    compare("");
    setZoom(1);
    setFocus(100);
    window.history.replaceState(null, "", "/studio?specimen=" + encodeURIComponent(next));
  }
  async function saveNote() {
    setSave("Saving…");
    try {
      await api("notes", {
        method: "POST",
        body: JSON.stringify({
          title: (s?.volcano || "Specimen") + " · " + result?.prediction,
          text: note || "Model identification: " + result?.prediction,
          specimen_id: id,
        }),
      });
      setSave("Saved to notebook.");
    } catch (e) {
      setSave(e.message);
    }
  }
  return (
    <>
      <div className="toolbar">
        <div>
          <p className="kicker">Identification studio</p>
          <h1>At the microscope.</h1>
        </div>
        <Link href="/atlas">Browse atlas ↗</Link>
      </div>
      {/* Conditional rendering with && : only shown if a different grain was saved */}
      {lastId && lastId !== id && specimens.some((v) => v.id === lastId) && (
        <button className="quiet" onClick={() => select(lastId)}>
          Continue with your last grain ({lastId}) ↺
        </button>
      )}
      <div className="studio">
        <section className="instrument">
          <div className="instrument-head">
            <span>Optical view</span>
            <span>{s?.id || "—"}</span>
          </div>
          {s ? (
            <div className={"lens " + (busy ? "scanning" : "")}>
              <img
                src={s.image}
                alt={"Ash grain from " + s.volcano}
                style={{
                  transform: "scale(" + zoom + ")",
                  filter: "blur(" + (100 - focus) / 20 + "px)",
                }}
              />
              {comparison && (
                <img
                  className="comparison"
                  src={comparison}
                  alt="Comparison specimen"
                  style={{ clipPath: "inset(0 0 0 " + position + "%)" }}
                />
              )}
              {comparison && <i className="split-line" style={{ left: position + "%" }} />}
            </div>
          ) : (
            <div className="lens">
              <p>Choose a specimen to begin.</p>
            </div>
          )}
          <div className="instrument-controls">
            <FocusDial value={focus} onChange={setFocus} />
            <label>
              Zoom · {zoom.toFixed(1)}×
              <input
                type="range"
                min="1"
                max="3"
                step=".1"
                value={zoom}
                onChange={(e) => setZoom(+e.target.value)}
              />
            </label>
          </div>
          {comparison && (
            <label>
              Comparison divider
              <input type="range" value={position} onChange={(e) => split(+e.target.value)} />
            </label>
          )}
        </section>
        <section className="observations">
          <p className="kicker">Specimen tray</p>
          <label>
            Select a grain
            <select value={s?.id || ""} onChange={(e) => select(e.target.value)}>
              {!s && <option value="">Select specimen</option>}
              {specimens.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.volcano} · {x.id}
                </option>
              ))}
            </select>
          </label>
          {s && (
            <>
              <h2>{s.volcano}</h2>
              <small>Collection group · {s.eruption}</small>
              {!result && (
                <>
                  <label>
                    Your identification (optional)
                    <select value={guess} onChange={(e) => setGuess(e.target.value)}>
                      <option value="">Skip identification</option>
                      {classes.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <button className="action" disabled={busy} onClick={() => analyze(s.id, guess)}>
                    {busy ? "Analyzing specimen…" : "Analyze specimen ↗"}
                  </button>
                </>
              )}
              {error && <p role="alert">{error}</p>}
              {result && (
                <div aria-live="polite" className="reveal">
                  <p className="kicker">Model identification</p>
                  <h2>{result.prediction}</h2>
                  <p>
                    Expert identification <strong>{result.expert_label}</strong>
                  </p>
                  {result.guess && (
                    <p>
                      Your selection <strong>{result.guess}</strong>
                    </p>
                  )}
                  {Object.entries(result.probabilities)
                    .sort((a, b) => b[1] - a[1])
                    .map(([label, p]) => (
                      <div className="prob" key={label}>
                        <span>{label}</span>
                        <b>{Math.round(100 * p)}%</b>
                        <meter aria-label={label + " probability"} min="0" max="1" value={p} />
                      </div>
                    ))}
                  <label>
                    Compare another specimen
                    <select value={comparison} onChange={(e) => compare(e.target.value)}>
                      <option value="">Single specimen</option>
                      {Object.entries(result.references).map(([label, key]) => (
                        <option key={key} value={"/specimens/" + key + ".webp"}>
                          {label} · {key}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Field observation
                    <textarea
                      value={note}
                      onChange={(e) => {
                        setNote(e.target.value);
                        setSave("");
                      }}
                      placeholder="What do you notice?"
                    />
                  </label>
                  <button
                    className="action"
                    disabled={save === "Saving…" || save === "Saved to notebook."}
                    onClick={saveNote}
                  >
                    Save observation
                  </button>
                  <p role="status">{save}</p>
                  <Link href="/notebook">Open notebook ↗</Link>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
