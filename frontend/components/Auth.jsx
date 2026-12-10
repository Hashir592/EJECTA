"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
export default function Auth({ register = false }) {
  const [email, setEmail] = useState(""),
    [pass, setPass] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [query, setQuery] = useState(null);
  const [showPass, setShowPass] = useState(false); // Lab 2: show/hide password
  const { login, register: signUp } = useAuth();
  const router = useRouter();
  useEffect(() => setQuery(location.search), []);
  async function submit(e) {
    e.preventDefault();
    fail("");
    wait(true);
    try {
      if (register) await signUp(email, pass);
      else await login(email, pass);
      const next = new URLSearchParams(location.search).get("next");
      router.push(
        next && /^\/(studio|metrics|admin|notebook)(\?|$)/.test(next)
          ? next
          : "/studio",
      );
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="auth-layout">
      <section>
        <p className="kicker">Laboratory access</p>
        <h1>{register ? "Join the lab." : "Welcome back."}</h1>
        <p className="lead">
          Examine the collection and keep your observations in a personal field
          notebook.
        </p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={query === null}
              required
            />
          </label>
          <label>
            Password
            <input
              type={showPass ? "text" : "password"}
              autoComplete={register ? "new-password" : "current-password"}
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              disabled={query === null}
              required
              pattern={register ? "(?=.*[A-Za-z])(?=.*[0-9]).{10,}" : undefined}
              minLength={register ? 10 : 1}
            />
          </label>
          <button
            type="button"
            className="quiet"
            onClick={() => setShowPass(!showPass)}
          >
            {showPass ? "Hide password" : "Show password"}
          </button>
          {register && (
            <small>
              Use at least 10 characters, including a letter and a number.
            </small>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="action" disabled={busy || query === null}>
            {busy
              ? "Connecting…"
              : register
                ? "Create account ↗"
                : "Enter the lab ↗"}
          </button>
        </form>
        {query !== null && (
          <Link href={(register ? "/login" : "/register") + query}>
            {register
              ? "Already registered? Sign in"
              : "New to EJECTA? Create an account"}
          </Link>
        )}
      </section>
      <div
        className="auth-image"
        role="img"
        aria-label="Crater rim in amber light"
      />
    </div>
  );
}
