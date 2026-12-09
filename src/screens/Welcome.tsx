export function Welcome({ onStart, onRestore }: { onStart: () => void; onRestore: () => void }) {
  return (
    <main className="welcome">
      <div>
        <div className="wordmark">streakonn <span className="on-dot" aria-hidden="true" /></div>
        <h1>Keep it on.</h1>
        <p>Count the days since you quit something, or the days you've kept something going.</p>
        <div className="welcome-points">
          <div><span className="label">01</span><span>A live counter from the moment you start, or from a day in the past.</span></div>
          <div><span className="label">02</span><span>A daily yes or no to keep it honest.</span></div>
          <div><span className="label">03</span><span>A slip never wipes your history. You switch back on.</span></div>
        </div>
      </div>
      <div>
        <p className="label" style={{ marginBottom: 12 }}>Nothing leaves your device</p>
        <button className="btn btn-ink btn-block" onClick={onStart}>Start your first streak</button>
        <button className="btn btn-ghost btn-block" onClick={onRestore}>Restore from a backup</button>
      </div>
    </main>
  );
}
