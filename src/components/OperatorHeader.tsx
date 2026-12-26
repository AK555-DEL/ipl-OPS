import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Delete,
  Download,
  HelpCircle,
  Home,
  KeyRound,
  LogIn,
  Rocket,
  RotateCcw,
  Search,
  Share2,
  Tv,
  Undo2,
  Users,
} from 'lucide-react';
import type { AuctionViewModel, CommandBody, Player } from '../auction/types.ts';
import { formatCurrency, formatPlayerCardMeta } from '../auction/engine.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

export type OperatorTab = 'stage' | 'squads' | 'stats';

interface OperatorHeaderProps {
  vm: AuctionViewModel;
  players: Player[];
  connected: boolean;
  activeTab: OperatorTab;
  onTabChange: (tab: OperatorTab) => void;
  busy: boolean;
  onSend: (cmd: CommandBody) => Promise<boolean>;
  onResetAuction: () => Promise<boolean>;
  onOpenPin: () => void;
  onOpenGuide: () => void;
  onOpenShare: () => void;
  hasPin: boolean;
  onNavigateLanding: () => void;
  onNavigateArena: () => void;
  onNavigateBid: () => void;
  onNavigateDeploy: () => void;
  onNavigateLogin: () => void;
}

export function OperatorHeader({
  vm,
  players,
  connected,
  activeTab,
  onTabChange,
  busy,
  onSend,
  onResetAuction,
  onOpenPin,
  onOpenGuide,
  onOpenShare,
  hasPin,
  onNavigateLanding,
  onNavigateArena,
  onNavigateBid,
  onNavigateDeploy,
  onNavigateLogin,
}: OperatorHeaderProps) {
  const { hostStatus } = useAuth();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (e.key === '/' && !inInput) {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
        setQuery('');
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return players
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q) ||
          p.country.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [players, query]);

  const handleCallPlayer = async (pid: string) => {
    const ok = await onSend({ type: 'next', pid });
    if (ok) {
      setQuery('');
      setSearchOpen(false);
      onTabChange('stage');
    }
  };

  return (
    <header className="grid grid-cols-[auto_minmax(140px,1fr)_auto] grid-rows-[48px_28px] items-center w-full px-3 border-b border-outline bg-surface shrink-0 z-40 gap-x-2">
      {/* Left: Home + Brand + Live Status + Section Tabs */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onNavigateLanding}
          data-testid="operator-home-btn"
          aria-label="Back to Landing Hub"
          title="Back to Landing Hub (/)"
          className="p-1.5 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted transition-colors shrink-0"
        >
          <Home className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-display text-xs xl:text-sm font-bold uppercase tracking-wider text-on-surface whitespace-nowrap">
            IPL Auction Ops
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold whitespace-nowrap ${
              connected
                ? 'border-live/40 bg-live/10 text-live'
                : 'border-error/40 bg-error/10 text-error'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-live' : 'bg-error'}`} />
            {connected ? 'WS CONNECTED' : 'WS OFFLINE'}
          </span>
        </div>

        <nav className="flex items-center gap-2.5 shrink-0 pl-1" aria-label="Operator sections">
          {(
            [
              ['stage', 'Floor'],
              ['squads', 'Squads'],
              ['stats', 'Stats'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={`font-mono text-[11px] pb-0.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === id
                  ? 'text-primary border-primary font-semibold'
                  : 'text-on-surface-muted border-transparent hover:text-on-surface'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Center: Quick Call-by-Name Search (sized for 1280px) */}
      <div className="relative flex-1 min-w-[140px] max-w-[230px] xl:max-w-[260px]" ref={boxRef}>
        <div className="relative flex items-center">
          <Search className="w-3 h-3 text-on-surface absolute left-2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Call player / ID..."
            aria-label="Search or call player by name"
            className="w-full bg-surface border border-outline rounded pl-7 pr-7 py-1 text-on-surface placeholder:text-on-surface-muted text-[11px] font-sans focus:outline-none focus:border-outline"
          />
          <kbd className="absolute right-1.5 px-1 py-0.2 rounded bg-surface-raised border border-outline text-on-surface-muted font-mono text-[9px]">
            /
          </kbd>
        </div>

        {searchOpen && query.trim() && (
          <div className="absolute left-0 right-0 top-full mt-1 w-80 bg-surface border border-outline/60 rounded  z-50 max-h-80 overflow-y-auto custom-scroll">
            {results.length === 0 ? (
              <div className="px-3 py-2.5 text-xs text-on-surface-muted">
                No players match &ldquo;{query.trim()}&rdquo;
              </div>
            ) : (
              results.map((p) => {
                const st = vm.status[p.id];
                const onFloor = vm.lot?.p.id === p.id;
                const canCall = !st && !onFloor && !vm.lot;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between px-3 py-2 border-b border-outline/50 last:border-b-0 hover:bg-surface/70"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-xs font-semibold text-on-surface truncate">
                        {p.name}{' '}
                        <span className="font-mono text-[10px] text-on-surface-muted">
                          · {p.id}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-on-surface-muted">
                        {formatPlayerCardMeta(p)} · {p.cc} · Base {formatCurrency(p.base)}
                      </div>
                    </div>
                    {onFloor ? (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-live/10 text-live border border-live/40 shrink-0">
                        LIVE IN ARENA
                      </span>
                    ) : st ? (
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded border uppercase shrink-0 ${
                          st === 'sold'
                            ? 'bg-surface-raised/20 text-on-surface-muted border-outline/40'
                            : 'bg-surface-raised/30 text-on-surface-muted border-outline/40'
                        }`}
                      >
                        {st}
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {vm.upNext.length < 3 && !vm.upNext.some((u) => u.id === p.id) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              const ok = await onSend({ type: 'queue_add', pid: p.id });
                              if (ok) {
                                setQuery('');
                                setSearchOpen(false);
                              }
                            }}
                            className="px-2 py-1 rounded bg-surface border border-outline hover:border-outline text-on-surface-muted font-mono text-[10px] font-bold disabled:opacity-40 whitespace-nowrap"
                          >
                            + Queue
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!canCall || busy}
                          onClick={() => handleCallPlayer(p.id)}
                          className="px-2.5 py-1 rounded bg-primary text-on-primary font-mono text-[10px] font-bold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          {vm.lot ? 'Arena Busy' : 'Send Now'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Right: Operational Actions, Global Sound Control & Screen Switchers */}
      <div className="flex items-center gap-1 shrink-0">
        <a
          href="/arena"
          onClick={(e) => {
            e.preventDefault();
            onNavigateArena();
          }}
          className="px-2 py-1 rounded border border-outline/60 bg-primary/15 hover:bg-primary/25 text-primary font-mono text-[10px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
          title="Open Read-Only Arena Team-Players Dashboard"
        >
          <Tv className="w-3.5 h-3.5 text-on-surface-muted" />
          <span>Arena</span>
        </a>

        <a
          href="/bid"
          onClick={(e) => {
            e.preventDefault();
            onNavigateBid();
          }}
          className="px-2 py-1 rounded border border-outline/60 bg-surface-raised/15 hover:bg-surface-raised/25 text-on-surface-muted font-mono text-[10px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
          title="Open User Bidding Console"
        >
          <Users className="w-3.5 h-3.5 text-on-surface-muted" />
          <span>Bid</span>
        </a>

        <button
          type="button"
          onClick={onOpenShare}
          data-testid="share-devices-btn"
          className="px-2 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted font-mono text-[10px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
          title="Share local Wi-Fi URLs & QR codes across laptops, tabs & phones"
        >
          <Share2 className="w-3.5 h-3.5 text-on-surface-muted" />
          <span>Share</span>
        </button>

        <a
          href="/deploy"
          onClick={(e) => {
            e.preventDefault();
            onNavigateDeploy();
          }}
          data-testid="nav-deploy-btn"
          className="p-1.5 rounded border border-outline bg-surface hover:border-outline text-on-surface hover:text-on-surface-muted transition-colors"
          title="Host Deployment Guide"
          aria-label="Deployment Guide"
        >
          <Rocket className="w-3.5 h-3.5 text-on-surface-muted" />
        </a>

        <a
          href="/login"
          onClick={(e) => {
            e.preventDefault();
            onNavigateLogin();
          }}
          data-testid="nav-login-btn"
          className="px-2 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted font-mono text-[10px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
          title="Host Login & Team Tokens"
        >
          <LogIn className="w-3.5 h-3.5 text-on-surface-muted" />
          <span>{hostStatus.hostLoggedIn ? 'Tokens' : 'Host'}</span>
        </a>

        <a
          href="/api/export.csv"
          download="auction-results.csv"
          className="p-1.5 rounded border border-outline bg-surface hover:bg-surface text-on-surface transition-colors"
          title="Export Auction Results CSV"
          aria-label="Export CSV"
        >
          <Download className="w-3.5 h-3.5" />
        </a>

        <button
          type="button"
          disabled={!vm.canUndo || busy}
          onClick={() => onSend({ type: 'undo' })}
          className="px-2 py-1 rounded border border-outline text-on-surface hover:text-on-surface hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-mono text-[10px] flex items-center gap-1 whitespace-nowrap"
          title="Undo last auction event (Ctrl+Z)"
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span>Undo</span>
        </button>

        <button
          type="button"
          disabled={!vm.lot || vm.lot.trail.length === 0 || busy}
          onClick={() => onSend({ type: 'resetbid' })}
          className="px-2 py-1 rounded border border-error/40 text-error hover:bg-error/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-mono text-[10px] flex items-center gap-1 whitespace-nowrap"
          title="Clear current lot bids"
        >
          <Delete className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>

        <button
          type="button"
          disabled={busy || resetting}
          onClick={() => setResetConfirmOpen(true)}
          data-testid="operator-reset-btn"
          className="px-2 py-1 rounded border border-error/40 bg-surface hover:bg-error/10 text-error disabled:opacity-40 transition-colors font-mono text-[10px] font-bold flex items-center gap-1 whitespace-nowrap"
          title="Reset entire auction ledger (creates backup first)"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={onOpenPin}
          className={`p-1.5 rounded border transition-colors ${
            hasPin
              ? 'border-outline/40 text-on-surface-muted bg-surface-raised/15'
              : 'border-outline text-on-surface hover:text-on-surface hover:bg-surface'
          }`}
          aria-label="Configure Operator PIN"
          title="Operator PIN"
        >
          <KeyRound className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenGuide}
          className="p-1.5 rounded border border-outline text-on-surface hover:text-on-surface hover:bg-surface transition-colors"
          aria-label="Operator Hotkey Guide"
          title="Hotkey Guide"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      <nav
        aria-label="Franchise live telemetry"
        className="col-span-3 row-start-2 -mx-3 h-7 flex items-stretch overflow-x-auto custom-scroll border-t border-outline/60 bg-background/70"
      >
        {vm.teams.map((team) => (
          <div
            key={team.id}
            className="flex shrink-0 items-center gap-1.5 px-2 border-r border-outline/50 font-mono text-[9px]"
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: team.c }}
              aria-hidden="true"
            />
            <span className="font-bold text-on-surface">{team.short}</span>
            <span className="text-on-surface-muted">
              {team.n}/{vm.cfg.max}
            </span>
            <span className={team.lead ? 'text-live font-bold' : 'text-on-surface-muted'}>
              {formatCurrency(team.purse)}
            </span>
          </div>
        ))}
      </nav>

      {resetConfirmOpen && (
        <div
          className="fixed inset-0 bg-surface/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          data-testid="reset-confirm-dialog"
        >
          <div className="bg-surface border-2 border-outline/65 rounded-xl max-w-md w-full p-5  space-y-3">
            <h3
              id="reset-dialog-title"
              className="font-display text-lg font-bold text-error flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Entire Auction?</span>
            </h3>
            <p className="font-sans text-xs text-on-surface leading-relaxed">
              This will clear all sold players, franchise title assignments, active bids, and
              queues back to a fresh start. A snapshot of the current ledger will be saved in{' '}
              <code className="text-on-surface-muted">data/backups/</code> before clearing.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetConfirmOpen(false)}
                className="px-3.5 py-1.5 rounded border border-outline text-on-surface hover:text-on-surface font-mono text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetting}
                data-testid="confirm-reset-auction-btn"
                onClick={async () => {
                  setResetting(true);
                  const ok = await onResetAuction();
                  setResetting(false);
                  if (ok) {
                    setResetConfirmOpen(false);
                  }
                }}
                className="px-4 py-1.5 rounded bg-error hover:bg-error/90 text-on-primary border border-error font-mono text-xs font-extrabold disabled:opacity-50"
              >
                {resetting ? 'Resetting...' : 'Yes, Reset Auction'}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
