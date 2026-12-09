import { useState } from 'react';
import { renamePet } from '../data/actions';
import type { Pet } from '../domain/pets';
import { Sheet } from '../ui/Sheet';

export function RenamePetSheet({ pet, open, onClose }: { pet: Pet; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} label="Name your pet">
      <RenameForm pet={pet} onClose={onClose} />
    </Sheet>
  );
}

function RenameForm({ pet, onClose }: { pet: Pet; onClose: () => void }) {
  const [name, setName] = useState(pet.name);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await renamePet(pet.runId, pet.chapter, name);
    onClose();
  };
  return (
    <form onSubmit={submit} noValidate>
      <h2 className="sheet-title" style={{ marginBottom: 16 }}>Name your pet</h2>
      <label className="field">
        <span className="label">Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="off" />
      </label>
      <button className="btn btn-ink btn-block" disabled={!name.trim()}>Save</button>
    </form>
  );
}
