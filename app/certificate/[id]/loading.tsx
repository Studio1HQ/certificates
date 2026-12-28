// Shown instantly while a certificate loads, so the page never feels stuck.
export default function Loading() {
  return (
    <main className="verify" aria-busy="true" aria-label="Loading certificate">
      <div className="sk-nav">
        <span className="sk sk-brand" />
        <span className="sk sk-pill" />
      </div>
      <div className="vc">
        <div className="verify-hero sk-hero">
          <span className="sk sk-title" />
          <span className="sk sk-line" />
          <span className="sk sk-btn" />
        </div>
        <div className="cert-frame sk sk-cert" />
      </div>
    </main>
  );
}
