export default function ResourceState({ error, reload }) {
  return error ? (
    <div role="alert">
      <p>{error}</p>
      <button onClick={reload}>Retry</button>
    </div>
  ) : (
    <p role="status" className="waiting">
      Retrieving records…
    </p>
  );
}
