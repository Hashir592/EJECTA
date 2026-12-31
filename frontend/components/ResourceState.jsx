// Lab 11: conditional rendering. Shows an error message with a Retry button (Lab 5: props + events).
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
