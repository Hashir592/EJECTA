"use client"; // error.js must be a Client Component (it uses the reset() button)
// Lab 9: error.js — if any page in this folder throws an error, Next.js shows this
// instead of crashing the whole site. reset() tries to render the page again.
export default function Error({ error, reset }) {
  return (
    <section>
      <p className="kicker">Something went wrong</p>
      <h1>This page could not be shown.</h1>
      <p role="alert">{error.message}</p>
      <button className="action" onClick={() => reset()}>
        Try again
      </button>
    </section>
  );
}
