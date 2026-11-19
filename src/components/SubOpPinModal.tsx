import { useState } from 'react';
import { AlertCircle, Gavel, Lock, ShieldAlert, Tv, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import type { SubOperatorRole } from '../auction/tokens.ts';

interface SubOpPinModalProps {
  open: boolean;
  onClose: () => void;
  onUnlocked: (role: SubOperatorRole) => void;
  onToast: (msg: string) => void;
}

export function SubOpPinModal({ open, onClose, onUnlocked, onToast }: SubOpPinModalProps) {
  const { redeemSubOpPin } = useAuth();
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) {
      setError('Enter the Display Operator PIN or Bids Operator PIN issued by the Main Operator.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await redeemSubOpPin(cleaned);
    setSubmitting(false);
    if (!res.ok || !res.role) {
      setError(res.error || 'Invalid Sub-Operator PIN');
      return;
    }
    setPinInput('');
    onToast(
      res.role === 'bids'
        ? 'Sub-Operator Unlocked: Bids Operator + Arena 1 Access'
        : 'Sub-Operator Unlocked: Arena 1 Display Access (Read-Only)'
    );
    onClose();
    onUnlocked(res.role);
  };

  return (
    <div
      className="fixed inset-0 bg-surface/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subop-pin-dialog-title"
      data-testid="subop-pin-modal"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-surface border-2 border-outline/70 rounded-xl max-w-md w-full p-5  space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/15 border border-outline/50 flex items-center justify-center">
              <Lock className="w-4 h-4 text-on-surface-muted" />
            </div>
            <div>
              <h3
                id="subop-pin-dialog-title"
                className="font-display text-lg font-bold text-on-surface leading-tight"
              >
                Sub-Operator PIN Entry
              </h3>
              <p className="font-mono text-[10px] text-on-surface-muted">
                EVENT ACCESS · NO MAIN OPERATOR CONTROLS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sub-Operator PIN modal"
            className="text-on-surface-muted hover:text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="bg-surface border border-outline rounded-lg p-2.5 space-y-1">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-on-surface-muted">
              <Tv className="w-3.5 h-3.5" />
              <span>DISPLAY PIN</span>
            </div>
            <p className="font-sans text-[11px] text-on-surface leading-snug">
              Opens <strong className="text-on-surface">Arena 1</strong> (/arena) read-only stage &amp; leader display.
            </p>
          </div>
          <div className="bg-surface border border-outline rounded-lg p-2.5 space-y-1">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-on-surface-muted">
              <Gavel className="w-3.5 h-3.5" />
              <span>BIDS OP PIN</span>
            </div>
            <p className="font-sans text-[11px] text-on-surface leading-snug">
              Opens <strong className="text-on-surface">Bids Desk</strong> + <strong className="text-on-surface">Arena 1</strong> to enter live bids.
            </p>
          </div>
        </div>

        <div className="bg-surface border border-outline rounded-lg px-3 py-2 flex items-start gap-2 font-mono text-[10px] text-on-surface">
          <ShieldAlert className="w-3.5 h-3.5 text-on-surface-muted shrink-0 mt-0.5" />
          <span>
            Sub-Operator PINs never grant Main Operator actions (releasing lots, Up Next queue, Mix &amp; Match, or Undo).
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-error/10 border border-error/40 rounded-md p-2.5 flex items-start gap-2 font-mono text-[11px] text-error"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="subop-pin-input"
            className="block font-mono text-[10px] text-on-surface-muted uppercase mb-1"
          >
            Enter 6-Digit Sub-Operator PIN
          </label>
          <input
            id="subop-pin-input"
            type="text"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="e.g. 482910"
            autoFocus
            data-testid="subop-pin-input"
            className="w-full bg-surface border-2 border-outline focus:border-outline rounded-lg px-3 py-2 text-base font-mono font-bold tracking-widest text-on-surface focus:outline-none uppercase"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-outline text-on-surface font-mono text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            data-testid="subop-pin-submit"
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-on-primary font-mono text-xs font-extrabold disabled:opacity-50"
          >
            {submitting ? 'Verifying...' : 'Unlock Sub-Operator'}
          </button>
        </div>
      </form>
    </div>
  );
}
