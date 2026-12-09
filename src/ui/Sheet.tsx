import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Bottom sheet on phones, centred dialog on wider screens.
 * Built on <dialog>, so focus trapping, Escape and inert background come from the browser.
 * Children mount only while open, so forms reset every time.
 */
export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  // The dialog's close event also fires when we close it because `open` turned false
  // (for example, going from the menu to another sheet). Only report closes the user made.
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={label}
      onClose={() => { if (openRef.current) onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {open && (
        <div className="sheet-panel">
          <div className="sheet-grab" />
          {children}
        </div>
      )}
    </dialog>
  );
}
