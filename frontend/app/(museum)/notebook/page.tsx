"use client";
import { useState } from "react";
import Link from "next/link";
import { api, type Prediction } from "@/lib/client";
import { useResource } from "@/lib/useResource";
import ResourceState from "@/components/ResourceState";
type Note = { id: string; specimen_id: string; title: string; text: string };
export default function Notebook() {
  const notes = useResource<Note[]>("notes"),
    history = useResource<Prediction[]>("history");
  const [edit, setEdit] = useState<Note | null>(null),
    [error, fail] = useState(""),
    [pending, wait] = useState(false);
  async function mutate(id: string, method: string, body?: string) {
    wait(true);
    fail("");
    try {
      await api("notes/" + id, { method, body });
      setEdit(null);
      await notes.reload();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p className="kicker">Personal collection</p>
      <h1>Field notebook.</h1>
      <div className="columns">
        <section>
          <h2>Observations</h2>
          {error && <p role="alert">{error}</p>}
          {notes.error || !notes.data ? (
            <ResourceState {...notes} />
          ) : notes.data.length ? (
            notes.data.map((n) => (
              <article className="entry" key={n.id}>
                {edit?.id === n.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void mutate(
                        n.id,
                        "PUT",
                        JSON.stringify({
                          title: edit.title,
                          text: edit.text,
                          specimen_id: n.specimen_id,
                        }),
                      );
                    }}
                  >
                    <label>
                      Title
                      <input
                        required
                        value={edit.title}
                        onChange={(e) =>
                          setEdit({ ...edit, title: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Observation
                      <textarea
                        aria-label="Observation"
                        value={edit.text}
                        onChange={(e) =>
                          setEdit({ ...edit, text: e.target.value })
                        }
                      />
                    </label>
                    <button disabled={pending}>Save changes</button>{" "}
                    <button type="button" onClick={() => setEdit(null)}>
                      Cancel
                    </button>
                  </form>
                ) : (
                  <>
                    <small>{n.specimen_id}</small>
                    <h3>{n.title}</h3>
                    <p>{n.text}</p>
                    <button onClick={() => setEdit(n)}>Edit</button>{" "}
                    <button
                      disabled={pending}
                      onClick={() => {
                        if (confirm("Delete this observation?"))
                          void mutate(n.id, "DELETE");
                      }}
                    >
                      Delete
                    </button>
                  </>
                )}
              </article>
            ))
          ) : (
            <p>
              Your first saved observation will appear here.{" "}
              <Link href="/studio">Examine a specimen ↗</Link>
            </p>
          )}
        </section>
        <section>
          <h2>Analysis history</h2>
          {history.error || !history.data ? (
            <ResourceState {...history} />
          ) : history.data.length ? (
            history.data.map((p) => (
              <Link
                className="log-row"
                href={"/studio?specimen=" + p.specimen_id}
                key={p.id}
              >
                <small>{p.specimen_id}</small>
                <strong>{p.prediction} ↗</strong>
                <span>{new Date(p.created_at).toLocaleString()}</span>
              </Link>
            ))
          ) : (
            <p>Run an analysis to start your history.</p>
          )}
        </section>
      </div>
    </>
  );
}
