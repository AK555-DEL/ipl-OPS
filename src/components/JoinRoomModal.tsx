import { useState } from 'react';
import { AlertCircle, ArrowRight, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';

interface JoinRoomModalProps {
  open: boolean;
  onClose: () => void;
  onJoined: (teamId: string) => void;
  onToast: (msg: string) => void;
}

export function JoinRoomModal({ open, onClose, onJoined, onToast }: JoinRoomModalProps) {
  const { redeemBidderToken } = useAuth();
  const [tokenInput, setTokenInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim();
    if (!cleaned) {
      setErrorMsg('Enter the team token given to you by the auction host.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    const res = await redeemBidderToken(cleaned);
    setSubmitting(false);
    if (!res.ok || !res.teamId) {
      setErrorMsg(res.error || 'Invalid room token');
      return;
    }
    onToast(`Joined room as ${res.name || res.short} (${res.token})`);
    setTokenInput('');
    onClose();
    onJoined(res.teamId);
  };

  return (
    <div
      className="fixed inset-0 bg-surface/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-room-title"
      data-testid="join-room-modal"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-surface border-2 border-outline/70 rounded-xl max-w-md w-full p-5  space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-surface-raised/20 border border-outline/50 flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-on-surface-muted" />
            </div>
            <div>
              <h2 id="join-room-title" className="font-display text-lg font-bold text-on-surface">
                Join Auction Room
              </h2>
              <p className="font-mono text-[10px] text-on-surface-muted">
                Participant Bidders · Token-Verified Access
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close join room dialog"
            className="p-1 rounded text-on-surface-muted hover:text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="font-sans text-xs text-on-surface leading-relaxed">
          Enter the unique room token assigned to your team by the host (e.g.{' '}
          <code className="text-on-surface-muted font-mono">T01-XXXX</code> for Team 1,{' '}
          <code className="text-on-surface-muted font-mono">T02-XXXX</code> for Team 2).
          No separate login account is needed for bidders.
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="bg-error/10 border border-error/40 rounded px-3 py-2 flex items-start gap-2 font-mono text-[11px] text-error"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="room-token-input"
            className="block font-mono text-[10px] text-on-surface-muted uppercase font-bold mb-1"
          >
            Team Room Token
          </label>
          <input
            id="room-token-input"
            type="text"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
            placeholder="e.g. T02-A7K9"
            autoFocus
            data-testid="room-token-input"
            className="w-full bg-surface border border-outline rounded-lg px-3 py-2.5 text-sm text-on-surface-muted font-mono font-bold tracking-wider uppercase focus:outline-none focus:border-outline"
          />
        </div>

        <div className="bg-surface border border-outline rounded p-2.5 flex items-center gap-2 font-mono text-[10px] text-on-surface-muted">
          <ShieldCheck className="w-4 h-4 text-on-surface-muted shrink-0" />
          <span>Squad Rule: Min 4 Bowlers &amp; 1 Wicketkeeper · 18–25 Players · Max 8 Overseas</span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded border border-outline text-on-surface font-mono text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            data-testid="submit-room-token-btn"
            className="px-4 py-2 rounded bg-surface-raised hover:bg-surface-raised/90 text-on-surface-muted border border-outline font-mono text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
          >
            <span>{submitting ? 'Verifying...' : 'Join the Bid'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
