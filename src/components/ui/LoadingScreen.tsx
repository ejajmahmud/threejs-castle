export function LoadingScreen() {
  return (
    <div className="loading" role="status" aria-live="polite">
      <div className="loading__spire" aria-hidden />
      <p className="loading__text">Raising the towers…</p>
    </div>
  );
}
