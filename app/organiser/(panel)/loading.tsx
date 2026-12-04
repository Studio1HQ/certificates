// Shown the moment you click anywhere in the dashboard, while the page loads.
export default function Loading() {
  return (
    <div className="o-loading" aria-busy="true" aria-label="Loading">
      <div className="o-loading-bar" />
      <span className="sk o-sk-crumb" />
      <span className="sk o-sk-title" />
      <span className="sk o-sk-line" />
      <div className="o-sk-grid">
        <span className="sk" />
        <span className="sk" />
        <span className="sk" />
        <span className="sk" />
      </div>
      <span className="sk o-sk-table" />
    </div>
  );
}
