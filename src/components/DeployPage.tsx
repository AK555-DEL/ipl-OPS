import { Home, LogIn, Rocket, SlidersHorizontal, Tv } from 'lucide-react';
import type { AuctionViewModel } from '../auction/types.ts';
import { FIREBASE_PROJECT_ID } from '../lib/firebase.ts';
import { DeployPanel } from './DeployPanel.tsx';

interface DeployPageProps {
  vm: AuctionViewModel;
  onNavigateLanding: () => void;
  onNavigateOperator: () => void;
  onNavigateArena: () => void;
  onNavigateLogin: () => void;
  onToast: (msg: string) => void;
}

export function DeployPage({
  vm,
  onNavigateLanding,
  onNavigateOperator,
  onNavigateArena,
  onNavigateLogin,
  onToast,
}: DeployPageProps) {
  return (
    <div
      className="w-screen h-screen overflow-hidden bg-surface text-on-surface flex flex-col"
      data-testid="deploy-page"
    >
      <header className="h-12 bg-surface border-b border-outline px-4 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded bg-surface-raised/15 border border-outline/50 flex items-center justify-center shrink-0">
            <Rocket className="w-4 h-4 text-on-surface-muted" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface-muted truncate">
              HOST DEPLOYMENT RUNBOOKS &amp; DIAGNOSTICS
            </h1>
            <span className="font-mono text-[9px] text-on-surface-muted hidden sm:block">
              Local LAN · Firebase ({FIREBASE_PROJECT_ID}) · Vercel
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
            onClick={onNavigateLogin}
            className="px-2.5 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface font-mono text-[11px] font-bold flex items-center gap-1"
          >
            <LogIn className="w-3.5 h-3.5 text-on-surface-muted" />
            <span>Host Login</span>
          </button>
          <button
            type="button"
            onClick={onNavigateArena}
            className="px-2.5 py-1 rounded border border-outline/60 bg-primary/15 hover:bg-primary/25 text-primary font-mono text-[11px] font-bold flex items-center gap-1"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Arena</span>
          </button>
          <button
            type="button"
            onClick={onNavigateOperator}
            className="px-2.5 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted font-mono text-[11px] font-bold flex items-center gap-1"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-on-surface-muted" />
            <span>Operator</span>
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3.5 flex items-start lg:items-center justify-center">
        <DeployPanel vm={vm} onNavigateLogin={onNavigateLogin} onToast={onToast} />
      </main>
    </div>
  );
}
