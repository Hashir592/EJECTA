"use client";
import { useState } from "react";
import { useResource } from "@/lib/useResource";
import { api, type Prediction } from "@/lib/client";
import ResourceState from "@/components/ResourceState";
type User = { id: string; email: string; role: string };
export default function Admin() {
  const users = useResource<User[]>("admin/users"),
    logs = useResource<Prediction[]>("admin/logs");
  const [msg, feedback] = useState(""),
    [busy, wait] = useState(false);
  async function act(path: string, method: string, body?: string) {
    wait(true);
    try {
      await api("admin/" + path, { method, body });
      feedback("Updated.");
      await users.reload();
    } catch (e) {
      feedback((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p className="kicker">Administration</p>
      <h1>Lab operations.</h1>
      {users.error || !users.data ? (
        <ResourceState {...users} />
      ) : (
        <>
          <button
            disabled={busy}
            className="action"
            onClick={() => act("reload", "POST")}
          >
            Reload trained model
          </button>
          <p role="status">{msg}</p>
          <h2>Registered users</h2>
          {users.data.map((u) => (
            <div className="user-row" key={u.id}>
              <strong>{u.email}</strong>
              <select
                disabled={busy}
                aria-label={"Role for " + u.email}
                value={u.role}
                onChange={(e) =>
                  act(
                    "users/" + u.id,
                    "PUT",
                    JSON.stringify({ role: e.target.value }),
                  )
                }
              >
                <option>user</option>
                <option>admin</option>
              </select>
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Remove this user?"))
                    void act("users/" + u.id, "DELETE");
                }}
              >
                Remove
              </button>
            </div>
          ))}
          <h2>Prediction logs</h2>
          {logs.error || !logs.data ? (
            <ResourceState {...logs} />
          ) : logs.data.length ? (
            logs.data.map((l) => (
              <p className="log-row" key={l.id}>
                {l.specimen_id} · {l.prediction} ·{" "}
                {new Date(l.created_at).toLocaleString()}
              </p>
            ))
          ) : (
            <p>No predictions yet.</p>
          )}
        </>
      )}
    </>
  );
}
