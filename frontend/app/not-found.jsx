// Lab 9: not-found.js — shown for any URL that does not exist, and whenever
// a page calls notFound() (e.g. /atlas/unknown-id). The response status is 404.
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="paper-main">
      <p className="kicker">404</p>
      <h1>Specimen not found.</h1>
      <p className="lead">This page is not part of the collection.</p>
      <Link className="action" href="/">
        Back to the exhibition ↗
      </Link>
    </main>
  );
}
