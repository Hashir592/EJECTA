"use client";
// Notebook page: Lab 12 CRUD on /notes (create, read, update, delete). Lab 7: useReducer; Lab 5: controlled form inputs and onSubmit.
// Notebook page (CSR): data is fetched in the browser after the page loads.
import { useReducer, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { useResource } from "@/hooks/useResource";
import ResourceState from "@/components/ResourceState";
// Lab 7: useReducer — all changes to the edit form go through one function,
// chosen by action.type. Easier to follow than several separate useState calls.
const closedForm = { id: null, title: "", text: "" };
function editReducer(state, action) {
  switch (action.type) {
    case "start": // open the form filled with this note
      return { id: action.note.id, title: action.note.title, text: action.note.text };
    case "change": // one field was typed into
      return { ...state, [action.field]: action.value };
    case "close":
      return closedForm;
    default:
      return state;
  }
}

export default function Notebook() {
  const [search, setSearch] = useState("");
  // Lab 12 routes: GET /notes?search=... and GET /notes/count
  const notes = useResource("notes?search=" + encodeURIComponent(search)),
    count = useResource("notes/count"),
    history = useResource("history");
  const [edit, dispatch] = useReducer(editReducer, closedForm);
  const [error, fail] = useState(""),
    [pending, wait] = useState(false);
  async function mutate(id, method, body) {
    wait(true);
    fail("");
    try {
      await api("notes/" + id, { method, body });
      dispatch({ type: "close" });
      await Promise.all([notes.reload(), count.reload()]);
    } catch (e) {
      fail(e.message);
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
          <h2>Observations {count.data && `(${count.data.count})`}</h2>
          <input
            type="search"
            placeholder="Search titles…"
            aria-label="Search observations"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {error && <p role="alert">{error}</p>}
          {notes.error || !notes.data ? (
            <ResourceState {...notes} />
          ) : notes.data.length ? (
            notes.data.map((n) => (
              <article className="entry" key={n.id}>
                {edit.id === n.id ? (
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
                          dispatch({ type: "change", field: "title", value: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Observation
                      <textarea
                        aria-label="Observation"
                        value={edit.text}
                        onChange={(e) =>
                          dispatch({ type: "change", field: "text", value: e.target.value })
                        }
                      />
                    </label>
                    <button disabled={pending}>Save changes</button>{" "}
                    <button type="button" onClick={() => dispatch({ type: "close" })}>
                      Cancel
                    </button>
                  </form>
                ) : (
                  <>
                    <small>{n.specimen_id}</small>
                    <h3>{n.title}</h3>
                    <p>{n.text}</p>
                    <button onClick={() => dispatch({ type: "start", note: n })}>Edit</button>{" "}
                    <button
                      disabled={pending}
                      onClick={() => {
                        if (confirm("Delete this observation?")) void mutate(n.id, "DELETE");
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
              {search
                ? "No observations match your search. "
                : "Your first saved observation will appear here. "}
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
              <Link className="log-row" href={"/studio?specimen=" + p.specimen_id} key={p.id}>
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
