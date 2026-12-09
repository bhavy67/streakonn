export function Welcome({ onStart, onRestore }: { onStart: () => void; onRestore: () => void }) {
  return (
    <main className="welcome">
      <div>
        <div className="wordmark">streakonn <span className="on-dot" aria-hidden="true" /></div>
        <h1>Keep it on.</h1>
        <p>Quit something or build something. Every 21 days you keep going, a pet grows up and is set free.</p>
        <div className="welcome-points">
          <div><span className="label">01</span><span>Every streak gets a pet. It grows a little each day.</span></div>
          <div><span className="label">02</span><span>A daily yes or no keeps it honest.</span></div>
          <div><span className="label">03</span><span>Slip before day 21 and the pet is gone. Your history never is.</span></div>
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
