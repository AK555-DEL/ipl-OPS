import { AlertCircle, Home, Rocket, ShieldCheck, SlidersHorizontal, Tv } from 'lucide-react';
import type { AuctionViewModel } from '../auction/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID } from '../lib/firebase.ts';
import { HostLoginPanel } from './HostLoginPanel.tsx';

interface LoginPageProps {
  vm: AuctionViewModel;
  requireAuthNotice?: string;
  onNavigateLanding: () => void;
  onNavigateOperator: () => void;
  onNavigateArena: () => void;
  onNavigateDeploy: () => void;
  onToast: (msg: string) => void;
}

export function LoginPage({
  vm,
  requireAuthNotice,
  onNavigateLanding,
  onNavigateOperator,
  onNavigateArena,
  onNavigateDeploy,
  onToast,
}: LoginPageProps) {
  const { hostToken, hostStatus } = useAuth();
  const isHostAuthenticated = Boolean(hostToken && hostStatus.hostLoggedIn);

  return (
    <div
      className="w-screen h-screen overflow-hidden bg-surface text-on-surface flex flex-col"
      data-testid="login-page"
    >
      <header className="h-12 bg-surface border-b border-outline px-4 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded bg-primary/15 border border-outline/50 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-on-surface-muted" />
          </div>
          <div className="min-w-0">
            <span className="font-display text-sm font-bold uppercase tracking-wider text-on-surface-muted block leading-tight truncate">
              IPL AUCTION OPS // HOST-ONLY LOGIN
            </span>
            <span className="font-mono text-[9px] text-on-surface-muted hidden sm:block">
              Project: {FIREBASE_PROJECT_ID} · Auth: {FIREBASE_AUTH_DOMAIN}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onNavigateLanding}
            className="px-2.5 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface font-mono text-[11px] font-bold flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5 text-on-surface-muted" />
            <span>Home</span>
          </button>
          <button
            type="button"
            onClick={onNavigateDeploy}
            className="px-2.5 py-1 rounded border border-outline/50 bg-surface-raised/15 hover:bg-surface-raised/25 text-on-surface-muted font-mono text-[11px] font-bold flex items-center gap-1"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Deploy</span>
          </button>
          <button
            type="button"
            onClick={onNavigateArena}
            className="px-2.5 py-1 rounded border border-outline/50 bg-primary/15 hover:bg-primary/25 text-primary font-mono text-[11px] font-bold flex items-center gap-1"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Arena</span>
          </button>
          {isHostAuthenticated && (
            <button
              type="button"
              onClick={onNavigateOperator}
              className="px-2.5 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted font-mono text-[11px] font-bold flex items-center gap-1"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-on-surface-muted" />
              <span>Operator</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3.5 flex flex-col items-center justify-center gap-3">
        {requireAuthNotice && (
          <div
            data-testid="operator-auth-gate-banner"
            className="w-full max-w-5xl bg-surface-raised/30 border border-outline/60 rounded-xl px-4 py-2 flex items-center gap-2 font-mono text-xs text-on-surface-muted"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{requireAuthNotice}</span>
          </div>
        )}
        <HostLoginPanel
          vm={vm}
          onNavigateOperator={onNavigateOperator}
          onNavigateDeploy={onNavigateDeploy}
          onToast={onToast}
        />
      </main>
    </div>
  );
}
