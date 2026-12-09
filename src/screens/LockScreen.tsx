import { useEffect, useState } from 'react';
import { eraseAll } from '../data/actions';
import { checkPin, clearPin, cooldownLeft } from '../lock/pin';
import { unlock } from '../lock/useLock';
import { ConfirmSheet } from '../ui/ConfirmSheet';
import { PinPad } from '../ui/PinPad';

export function LockScreen() {
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(() => cooldownLeft());
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait(cooldownLeft()), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const onComplete = async (pin: string) => {
    if (await checkPin(pin)) return unlock();
    const left = cooldownLeft();
    setWait(left);
    setError(left > 0 ? null : 'Wrong PIN. Try again.');
  };

  return (
    <main className="lock">
      <div className="wordmark">streakonn <span className="on-dot" aria-hidden="true" /></div>
      <PinPad
        title="Enter your PIN"
        error={wait > 0 ? `Too many tries. Wait ${Math.ceil(wait / 1000)} seconds.` : error}
        disabled={wait > 0}
        onComplete={onComplete}
      />
      <button className="link-btn" onClick={() => setForgot(true)}>Forgot your PIN?</button>

      <ConfirmSheet
        open={forgot} onClose={() => setForgot(false)} danger
        title="Erase everything?" confirmLabel="Erase and start over"
        onConfirm={async () => { await eraseAll(); clearPin(); unlock(); }}
      >
        A forgotten PIN can't be recovered. The only way back in is to erase every streak on this device. If you have a backup file, you can import it afterwards.
      </ConfirmSheet>
    </main>
  );
}
