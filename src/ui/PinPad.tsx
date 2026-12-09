import { useEffect, useRef, useState } from 'react';
import { PIN_LENGTH } from '../lock/pin';
import { Icon } from './Icon';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

/**
 * Four-digit keypad. Calls onComplete once the last digit is entered and then
 * clears itself. Works with a hardware keyboard too.
 */
export function PinPad({ title, message, error, disabled, onComplete }: {
  title: string;
  message?: string;
  error?: string | null;
  disabled?: boolean;
  onComplete: (pin: string) => void | Promise<void>;
}) {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);

  const press = (k: string) => {
    if (disabled || busy) return;
    if (k === 'del') return setPin((p) => p.slice(0, -1));
    const next = (pin + k).slice(0, PIN_LENGTH);
    setPin(next);
    if (next.length === PIN_LENGTH) {
      setBusy(true);
      void Promise.resolve(onComplete(next)).finally(() => { setPin(''); setBusy(false); });
    }
  };

  // Hardware keyboard: always call the latest press().
  const pressRef = useRef(press);
  pressRef.current = press;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^\d$/.test(e.key)) pressRef.current(e.key);
      else if (e.key === 'Backspace') pressRef.current('del');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="pinpad">
      <h2 className="pin-title">{title}</h2>
      <div className={`pin-dots${error ? ' is-error' : ''}`} role="status" aria-label={`${pin.length} of ${PIN_LENGTH} digits entered`} key={error ?? ''}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => <span key={i} className={i < pin.length ? 'is-on' : ''} />)}
      </div>
      <p className={`pin-msg${error ? ' is-error' : ''}`} aria-live="polite">{error ?? message ?? ' '}</p>
      <div className="pin-keys">
        {KEYS.map((k, i) => k === '' ? <span key={i} /> : (
          <button key={i} type="button" className={`pin-key${k === 'del' ? ' is-del' : ''}`} disabled={disabled || busy}
            aria-label={k === 'del' ? 'Delete' : k} onClick={() => press(k)}>
            {k === 'del' ? <Icon name="backspace" size={24} /> : k}
          </button>
        ))}
      </div>
    </div>
  );
}
