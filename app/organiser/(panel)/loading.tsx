// Shown the moment you click anywhere in the dashboard, while the page loads.
export default function Loading() {
  return (
    <div className="o-loading" aria-busy="true" aria-label="Loading">
      <span className="o-sk o-sk-title" />
      <span className="o-sk o-sk-line" />
      <div className="o-sum">
        <span className="o-sk o-sk-card" />
        <span className="o-sk o-sk-card" />
        <span className="o-sk o-sk-card" />
        <span className="o-sk o-sk-card" />
      </div>
      <span className="o-sk o-sk-list" />
    </div>
  );
}
