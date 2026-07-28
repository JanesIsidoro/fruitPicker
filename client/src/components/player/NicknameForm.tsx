import type { FormEvent } from 'react';
import { NICKNAME_MAX_LEN } from '@fruitpicker/shared';

interface NicknameFormProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  submitting: boolean;
  error: string | null;
}

export function NicknameForm({ value, onChange, onSubmit, submitting, error }: NicknameFormProps) {
  return (
    <form className="nickname-form" onSubmit={onSubmit}>
      <label htmlFor="nickname">Pick a nickname</label>
      <input
        id="nickname"
        type="text"
        value={value}
        maxLength={NICKNAME_MAX_LEN}
        autoFocus
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. Ana"
      />
      {error && <p className="nickname-form-error">{error}</p>}
      <button type="submit" disabled={submitting || value.trim().length === 0}>
        {submitting ? 'Joining…' : 'Join game'}
      </button>
    </form>
  );
}
