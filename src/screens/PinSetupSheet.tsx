import { useState } from 'react';
import { checkPin, clearPin, cooldownLeft, setPin } from '../lock/pin';
import { PinPad } from '../ui/PinPad';
import { Sheet } from '../ui/Sheet';
import { showToast } from '../ui/toast';

export type PinMode = 'set' | 'change' | 'off';

/** Set, change or turn off the PIN. Changing or turning off asks for the current PIN first. */
export function PinSetupSheet({ mode, onClose }: { mode: PinMode | null; onClose: () => void }) {
  return (
    <Sheet open={mode !== null} onClose={onClose} label="App lock">
      {mode && <Flow mode={mode} onClose={onClose} />}
    </Sheet>
  );
}

type Step = 'current' | 'new' | 'confirm';

function Flow({ mode, onClose }: { mode: PinMode; onClose: () => void }) {
  const [step, setStep] = useState<Step>(mode === 'set' ? 'new' : 'current');
  const [first, setFirst] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onComplete = async (pin: string) => {
    setError(null);
    if (step === 'current') {
      if (!(await checkPin(pin))) {
        return setError(cooldownLeft() > 0 ? 'Too many tries. Wait 30 seconds.' : 'Wrong PIN. Try again.');
      }
      if (mode === 'off') {
        clearPin();
        showToast({ title: 'App lock is off.' });
        return onClose();
      }
      return setStep('new');
    }
    if (step === 'new') {
      setFirst(pin);
      return setStep('confirm');
    }
    if (pin !== first) {
      setStep('new');
      return setError("The PINs didn't match. Start again.");
    }
    await setPin(pin);
    showToast({ title: mode === 'set' ? 'App lock is on.' : 'PIN changed.' });
    onClose();
  };

  const title = step === 'current' ? 'Enter your current PIN' : step === 'new' ? 'Choose a 4-digit PIN' : 'Enter it again';
  const message = step === 'new' ? "There's no way to recover a forgotten PIN." : undefined;
  return (
    <>
      <PinPad key={step} title={title} message={message} error={error} onComplete={onComplete} />
      <button className="btn btn-ghost btn-block" onClick={onClose}>Cancel</button>
    </>
  );
}
