import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Gavel,
  Globe2,
  Home,
  Layers,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  Radio,
  Rocket,
  Search,
  Share2,
  SlidersHorizontal,
  Terminal,
  Tv,
  Users,
  Verified,
  Wifi,
} from 'lucide-react';
import type { AuctionViewModel, LastOutcome, LotCategory, Player } from '../auction/types.ts';
import { formatCurrency, formatLakhs, formatPlayerCardMeta, formatRole } from '../auction/engine.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useAudioSettings } from '../contexts/AudioSettingsContext.tsx';
import { GlobalSoundControl } from './GlobalSoundControl.tsx';
import { PlayerPortrait } from './PlayerPortrait.tsx';
import { StagePlayerCard } from './StagePlayerCard.tsx';
import { ArenaLivePrice } from './ArenaLivePrice.tsx';
import { PlayerTeamLogoPill, TeamLogoBadge } from './TeamLogoBadge.tsx';
import { useAuctionAudioCues } from '../hooks/useAuctionAudioCues.ts';
import { resolveStageHoldPlayer } from '../lib/stageCard.ts';
import {
  DASHBOARD_ROLE_QUOTAS,
  DASHBOARD_SQUAD_TARGET,
  computeTeamDashboardMetrics,
  countTeamsMeetingCriteria,
  formatRatingAvg,
  sortTeamDashboardMetrics,
  type DashboardSortDirection,
  type DashboardSortMetric,
} from '../lib/arenaDashboard.ts';

interface ArenaDisplayProps {
  vm: AuctionViewModel;
  players: Player[];
  connected: boolean;
  onNavigateLanding: () => void;
  onNavigateOperator: () => void;
  onNavigateBidsOp: () => void;
  onNavigateBid: () => void;
  onNavigateDeploy: () => void;
  onNavigateLogin: () => void;
  onOpenShare: () => void;
  onToast?: (msg: string) => void;
}

const CATEGORY_LABEL: Record<LotCategory, string> = {
  TITLE: 'FRANCHISE TITLE · 3:00',
  MAVERICK: 'MAVERICK · 5:00',
  CAPPED: 'CAPPED · 3:00',
  UNCAPPED: 'UNCAPPED · 2:00',
};

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ArenaDisplay({
  vm,
  players,
  connected,
  onNavigateLanding,
  onNavigateOperator,
  onNavigateBidsOp,
  onNavigateBid,
  onNavigateDeploy,
  onNavigateLogin,
  onOpenShare,
  onToast,
}: ArenaDisplayProps) {
  const {
    hostToken,
    hostStatus,
    subOpRole,
    redeemSubOpPin,
    leaveSubOpSession,
  } = useAuth();
  const isHostAuthenticated = Boolean(hostToken && hostStatus.hostLoggedIn);
  const hasArenaAccess = isHostAuthenticated || subOpRole === 'display' || subOpRole === 'bids';

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const [overlayOutcome, setOverlayOutcome] = useState<LastOutcome | null>(null);
  const { muted } = useAudioSettings();
  const [arenaView, setArenaView] = useState<'dashboard' | 'stage' | 'livePrice'>(() => {
    try {
      const viewParam = new URLSearchParams(window.location.search).get('view');
      if (viewParam === 'live-price' || viewParam === 'livePrice') return 'livePrice';
      if (viewParam === 'stage') return 'stage';
      if (viewParam === 'dashboard') return 'dashboard';
    } catch {
      // ignore invalid URL search
    }
    return vm.lot ? 'stage' : 'dashboard';
  });
  const [dashTab, setDashTab] = useState<'teams' | 'players'>('teams');
  const [dashDeckFilter, setDashDeckFilter] = useState<number | 'ALL'>('ALL');
  const [dashQuery, setDashQuery] = useState('');
  const [dashSortMetric, setDashSortMetric] = useState<DashboardSortMetric>('overall');
  const [dashSortDir, setDashSortDir] = useState<DashboardSortDirection>('desc');

  const [nowMs, setNowMs] = useState(() => Date.now());

  const prevSeqRef = useRef<number | null>(null);
  const prevLotIdRef = useRef<string | null>(vm.lot?.p.id ?? null);
  const timerRef = useRef<number | null>(null);

  const lot = vm.lot;

  // Auto-switch to stage when a new lot goes live unless pinned to Live Price
  useEffect(() => {
    const lotId = lot?.p.id ?? null;
    if (lotId && lotId !== prevLotIdRef.current) {
      setArenaView((prev) => (prev === 'livePrice' ? 'livePrice' : 'stage'));
    }
    prevLotIdRef.current = lotId;
  }, [lot?.p.id]);

  // Sync smooth client clock with server timestamp
  useEffect(() => {
    const offset = vm.serverNow ? Date.now() - vm.serverNow : 0;
    setNowMs(Date.now() - offset);
    const id = window.setInterval(() => {
      setNowMs(Date.now() - offset);
    }, 200);
    return () => window.clearInterval(id);
  }, [vm.serverNow, vm.seq]);

  // Detect new SOLD/UNSOLD overlay
  useEffect(() => {
    const prev = prevSeqRef.current;
    prevSeqRef.current = vm.seq;

    const isFreshLiveTransition = prev !== null && vm.seq > prev && Boolean(vm.last) && !lot;
    const isRecentOnMount =
      prev === null &&
      Boolean(vm.last) &&
      !lot &&
      vm.last !== null &&
      Math.abs((vm.serverNow || Date.now()) - vm.last.ts) < 8000;

    if ((isFreshLiveTransition || isRecentOnMount) && vm.last) {
      setOverlayOutcome(vm.last);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setOverlayOutcome(null);
      }, 5000);
    } else if (prev !== null && vm.seq < prev) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setOverlayOutcome(null);
    } else if (!vm.last || lot) {
      setOverlayOutcome(null);
    }
  }, [vm.seq, vm.last, vm.serverNow, lot]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const remainingSec = lot ? Math.max(0, Math.ceil((lot.expiresAt - nowMs) / 1000)) : 0;
  useAuctionAudioCues(vm, remainingSec, !muted);

  const upcomingStrip = vm.upNext.length > 0 ? vm.upNext : vm.queue.slice(0, 3);
  const stageHold = useMemo(
    () => resolveStageHoldPlayer(lot, vm.last, upcomingStrip, players),
    [lot, vm.last, upcomingStrip, players]
  );

  const leader = useMemo(() => {
    if (lot?.team) return vm.teams.find((t) => t.id === lot.team) ?? null;
    if (!lot && vm.last?.t === 'SOLD' && vm.last.team) {
      return vm.teams.find((t) => t.id === vm.last?.team) ?? null;
    }
    return null;
  }, [lot, vm.last, vm.teams]);

  const totalOverseasCapacity = vm.teams.length * vm.cfg.os; // 11 x 8 = 88
  const usedOverseasSlots = useMemo(
    () => vm.teams.reduce((sum, t) => sum + t.os, 0),
    [vm.teams]
  );
  const remainingOverseasSlots = Math.max(0, totalOverseasCapacity - usedOverseasSlots);

  // Build map of player/title ownership for Dashboard All Players Data view
  const ownershipByLotId = useMemo(() => {
    const map = new Map<string, { teamShort: string; teamName: string; price: number }>();
    for (const t of vm.teams) {
      if (t.titleId) {
        map.set(t.titleId, {
          teamShort: t.short,
          teamName: t.name,
          price: t.titlePrice,
        });
      }
      for (const sp of t.squad) {
        map.set(sp.id, {
          teamShort: t.short,
          teamName: t.name,
          price: sp.price,
        });
      }
    }
    return map;
  }, [vm.teams]);

  const filteredDashboardPlayers = useMemo(() => {
    const q = dashQuery.trim().toLowerCase();
    return players.filter((p) => {
      if (dashDeckFilter !== 'ALL' && p.deck !== dashDeckFilter) return false;
      if (!q) return true;
      const owner = ownershipByLotId.get(p.id);
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.deckName.toLowerCase().includes(q) ||
        (owner?.teamShort.toLowerCase().includes(q) ?? false) ||
        (owner?.teamName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [players, dashDeckFilter, dashQuery, ownershipByLotId]);

  const recentOutcomeTeam =
    vm.last?.t === 'SOLD' && vm.last.team
      ? vm.teams.find((t) => t.id === vm.last?.team) ?? null
      : null;

  const teamMetrics = useMemo(
    () => computeTeamDashboardMetrics(vm.teams, players),
    [vm.teams, players]
  );

  const sortedTeamMetrics = useMemo(
    () => sortTeamDashboardMetrics(teamMetrics, dashSortMetric, dashSortDir),
    [teamMetrics, dashSortMetric, dashSortDir]
  );

  const criteriaSummary = useMemo(
    () => countTeamsMeetingCriteria(teamMetrics),
    [teamMetrics]
  );

  const handleMetricSelect = (metric: DashboardSortMetric) => {
    if (dashSortMetric === metric) {
      setDashSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setDashSortMetric(metric);
      setDashSortDir('desc');
    }
  };

  const handleArenaPinUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) {
      setPinError('Enter the Display Operator PIN (or Bids Operator PIN) from the Main Operator.');
      return;
    }
    setUnlocking(true);
    setPinError(null);
    const res = await redeemSubOpPin(cleaned);
    setUnlocking(false);
    if (!res.ok || !res.role) {
      setPinError(res.error || 'Invalid Sub-Operator PIN');
      return;
    }
    setPinInput('');
    onToast?.(
      res.role === 'bids'
        ? 'Arena 1 + Bids Operator unlocked!'
        : 'Arena 1 Display unlocked (Sub-Operator read-only)'
    );
  };

  if (!hasArenaAccess) {
    return (
      <div
        className="w-screen h-screen overflow-hidden flex flex-col bg-surface text-on-surface"
        data-testid="arena-pin-gate"
      >
        <header className="h-12 bg-surface border-b border-outline px-4 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNavigateLanding}
              aria-label="Back to Landing Hub"
              className="p-1.5 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <span className="font-display text-sm font-extrabold uppercase tracking-wider text-on-surface-muted">
              IPL AUCTION // ARENA 1 DISPLAY
            </span>
          </div>
          <GlobalSoundControl compact />
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <form
            onSubmit={handleArenaPinUnlock}
            className="w-full max-w-md bg-surface border-2 border-outline/60 rounded-xl p-5  space-y-3.5"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-surface-raised/20 border border-outline/50 flex items-center justify-center shrink-0">
                <Tv className="w-5 h-5 text-on-surface-muted" />
              </div>
              <div>
                <h1 className="font-display text-lg font-extrabold text-on-surface leading-tight">
                  Arena 1 Sub-Operator Unlock
                </h1>
                <p className="font-mono text-[10px] text-on-surface-muted">
                  DISPLAY PIN OR BIDS OP PIN REQUIRED
                </p>
              </div>
            </div>

            <p className="font-sans text-xs text-on-surface leading-relaxed">
              Enter the event PIN issued by the Main Operator to display{' '}
              <strong className="text-on-surface-muted">Arena 1</strong> on this laptop. This grants
              sub-operator display access without full Main Operator controls.
            </p>

            {pinError && (
              <div
                role="alert"
                className="bg-error/10 border border-error/40 rounded-md p-2.5 flex items-start gap-2 font-mono text-[11px] text-error"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{pinError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="arena-subop-pin-input"
                className="block font-mono text-[10px] text-on-surface-muted uppercase mb-1"
              >
                Enter Sub-Operator PIN
              </label>
              <input
                id="arena-subop-pin-input"
                type="text"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter 6-digit PIN"
                autoFocus
                data-testid="arena-pin-input"
                className="w-full bg-surface border-2 border-outline focus:border-outline rounded-lg px-3 py-2 text-base font-mono font-bold tracking-widest text-on-surface focus:outline-none uppercase"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onNavigateLanding}
                className="px-3.5 py-2 rounded-lg border border-outline text-on-surface font-mono text-xs"
              >
                Back to Hub
              </button>
              <button
                type="submit"
                disabled={unlocking}
                data-testid="arena-pin-submit"
                className="px-4 py-2 rounded-lg bg-surface-raised hover:bg-surface-raised/90 text-on-surface-muted border border-outline font-mono text-xs font-extrabold disabled:opacity-50 flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{unlocking ? 'Verifying...' : 'Display Arena 1'}</span>
              </button>
            </div>
          </form>
        </main>
      </div>
    );
  }

  const headerControls = (
    <div className="flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={onNavigateLanding}
        aria-label="Back to Landing Hub"
        title="Landing Hub (/)"
        className="p-1.5 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted transition-colors"
      >
        <Home className="w-3.5 h-3.5" />
      </button>

      <div className="flex items-center bg-surface p-0.5 rounded border border-outline">
        <button
          type="button"
          onClick={() => {
            setOverlayOutcome(null);
            setArenaView('dashboard');
          }}
          data-testid="arena-tab-dashboard"
          className={`px-2 py-0.5 rounded font-mono text-[10px] flex items-center gap-1 transition-colors whitespace-nowrap ${
            !overlayOutcome && arenaView === 'dashboard'
              ? 'bg-primary text-on-primary font-bold'
              : 'text-on-surface hover:text-on-surface'
          }`}
        >
          <LayoutGrid className="w-3 h-3" />
          <span>Dashboard</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setOverlayOutcome(null);
            setArenaView('stage');
          }}
          data-testid="arena-tab-stage"
          className={`px-2 py-0.5 rounded font-mono text-[10px] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
            !overlayOutcome && arenaView === 'stage'
              ? 'bg-primary text-on-primary font-bold'
              : 'text-on-surface hover:text-on-surface'
          }`}
        >
          <Tv className="w-3 h-3" />
          <span>Stage</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setOverlayOutcome(null);
            setArenaView('livePrice');
          }}
          data-testid="arena-tab-live-price"
          className={`px-2 py-0.5 rounded font-mono text-[10px] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
            !overlayOutcome && arenaView === 'livePrice'
              ? 'bg-primary text-on-primary font-bold'
              : 'text-on-surface hover:text-on-surface'
          }`}
        >
          <Flame className="w-3 h-3" />
          <span>Live Price</span>
        </button>
      </div>

      <GlobalSoundControl compact />

      {(isHostAuthenticated || subOpRole === 'bids') && (
        <a
          href="/bids-op"
          onClick={(e) => {
            e.preventDefault();
            onNavigateBidsOp();
          }}
          data-testid="arena-to-bids-op"
          className="px-2 py-1 rounded border border-outline/70 bg-primary/15 hover:bg-primary/25 text-primary font-mono text-[10px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
          title="Open Bids Operator Console"
        >
          <Gavel className="w-3.5 h-3.5" />
          <span>Bids Desk</span>
        </a>
      )}

      {isHostAuthenticated && (
        <a
          href="/bid"
          onClick={(e) => {
            e.preventDefault();
            onNavigateBid();
          }}
          className="px-2 py-1 rounded border border-outline/60 bg-surface-raised/15 hover:bg-surface-raised/25 text-on-surface-muted font-mono text-[10px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
          title="Open User Bidding Console"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Bid</span>
        </a>
      )}

      <button
        type="button"
        onClick={onOpenShare}
        className="px-2 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted font-mono text-[10px] flex items-center gap-1 whitespace-nowrap"
        title="Share LAN URLs & QR codes"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span className="hidden 2xl:inline">Share</span>
      </button>

      {isHostAuthenticated ? (
        <>
          <a
            href="/deploy"
            onClick={(e) => {
              e.preventDefault();
              onNavigateDeploy();
            }}
            className="hidden sm:flex p-1.5 rounded border border-outline bg-surface hover:border-outline text-on-surface hover:text-on-surface-muted transition-colors"
            title="Deployment Guide & Logo Storage"
            aria-label="Deploy Guide"
          >
            <Rocket className="w-3.5 h-3.5" />
          </a>

          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault();
              onNavigateLogin();
            }}
            className="hidden sm:flex px-2 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface hover:text-on-surface-muted font-mono text-[10px] items-center gap-1 transition-colors whitespace-nowrap"
            title="Host Login"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Host</span>
          </a>

          <a
            href="/operator"
            onClick={(e) => {
              e.preventDefault();
              onNavigateOperator();
            }}
            data-testid="arena-operator-link"
            className="px-2 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted font-mono text-[10px] flex items-center gap-1 transition-colors whitespace-nowrap"
            title="Switch to Host / Operator Queue Desk"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-on-surface-muted" />
            <span>Operator</span>
          </a>
        </>
      ) : (
        <button
          type="button"
          onClick={() => {
            leaveSubOpSession();
            onToast?.('Exited Sub-Operator Arena 1 session');
          }}
          data-testid="arena-exit-pin"
          className="px-2 py-1 rounded border border-outline/50 bg-surface-raised/25 hover:bg-surface-raised/45 text-on-surface-muted font-mono text-[10px] font-bold flex items-center gap-1 whitespace-nowrap"
          title="Exit Sub-Operator Display Session"
        >
          <LogOut className="w-3 h-3" />
          <span>{subOpRole === 'bids' ? 'Sub-Op: Bids' : 'Sub-Op: Display'}</span>
        </button>
      )}
    </div>
  );

  // =========================================================================
  // 1. MONUMENTAL SOLD / UNSOLD BROADCAST OVERLAY
  // =========================================================================
  if (overlayOutcome) {
    const isSold = overlayOutcome.t === 'SOLD';
    const buyer = overlayOutcome.team
      ? vm.teams.find((t) => t.id === overlayOutcome.team) ?? null
      : null;
    const finalPrice = overlayOutcome.price ?? overlayOutcome.p.base;
    const jump = finalPrice - overlayOutcome.p.base;
    const mult = (finalPrice / Math.max(1, overlayOutcome.p.base)).toFixed(2);
    const nextUp = upcomingStrip[0] ?? null;

    return (
      <div
        className="w-screen h-screen overflow-hidden bg-surface text-on-surface flex flex-col justify-between select-none scanline-grid relative"
        data-testid="arena-overlay"
        data-outcome={overlayOutcome.t}
      >
        <header className="bg-surface text-on-surface-muted flex justify-between items-center w-full px-5 py-2 border-b border-outline z-40 shrink-0 gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`w-2.5 h-2.5 rounded-full ${isSold ? 'bg-surface-raised' : 'bg-surface-raised'}`}
              style={{ boxShadow: isSold ? '0 0 8px var(--color-live)' : 'none' }}
            />
            <span className="font-display text-lg uppercase tracking-wider font-bold text-on-surface-muted whitespace-nowrap">
              IPL AUCTION OPS // ARENA
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 bg-surface-raised/40 border border-outline/50 px-3 py-1 rounded">
              <Gavel className="w-4 h-4 text-on-surface-muted" />
              <span className="font-mono text-xs text-on-surface-muted font-bold tracking-wider">
                {isSold ? 'HAMMER DOWN // SOLD CONFIRMED' : 'TIME EXPIRED // LOT UNSOLD'}
              </span>
            </div>
            {headerControls}
          </div>
        </header>

        <main className="relative z-20 flex-1 flex flex-col items-center justify-center px-6 py-4">
          <div
            className={`absolute w-[680px] h-[320px] rounded-full blur-[120px] pointer-events-none ${
              isSold ? 'bg-surface-raised/25' : 'bg-surface-raised/25'
            }`}
          />

          <div className="w-full max-w-6xl flex flex-col items-center">
            <div className="flex flex-col items-center mb-3">
              <div className="flex items-center gap-3 mb-1">
                <span
                  className={`h-px w-16 bg-gradient-to-r from-transparent ${
                    isSold ? 'to-surface-raised' : 'to-surface-raised'
                  }`}
                />
                <span
                  className={`font-mono text-xs font-bold tracking-[0.3em] uppercase ${
                    isSold ? 'text-on-surface-muted' : 'text-on-surface-muted'
                  }`}
                >
                  OFFICIAL ARENA HAMMER CONFIRMATION
                </span>
                <span
                  className={`h-px w-16 bg-gradient-to-l from-transparent ${
                    isSold ? 'to-surface-raised' : 'to-surface-raised'
                  }`}
                />
              </div>
              <h1
                className={`text-6xl lg:text-7xl leading-[0.88] font-mono font-black tracking-[-0.04em] uppercase ${
                  isSold ? 'text-on-surface-muted text-glow-emerald' : 'text-on-surface-muted text-glow-madder'
                }`}
              >
                {isSold ? 'SOLD' : 'UNSOLD'}
              </h1>
            </div>

            <div
              className={`w-full bg-surface/95 backdrop-blur-md border-2 rounded-lg p-4 box-glow-active relative overflow-hidden ${
                isSold ? 'border-outline/70' : 'border-outline/65'
              }`}
            >
              <div className="grid grid-cols-12 gap-4 items-center">
                <div className="col-span-12 lg:col-span-4 flex items-center gap-3 lg:border-r border-outline/60 lg:pr-3">
                  <div
                    className="relative w-20 h-20 rounded border border-outline shrink-0 overflow-hidden"
                    data-testid={overlayOutcome.p.os ? 'overseas-player-80x80' : 'sold-player-80x80'}
                  >
                    <PlayerPortrait
                      player={overlayOutcome.p}
                      teamShort={buyer?.short}
                      size="lg"
                      className="w-20 h-20"
                    />
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <div className="inline-flex items-center gap-1.5 bg-surface px-2 py-0.5 rounded border border-outline w-fit">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      <span className="font-mono text-[10px] text-on-surface-muted uppercase font-semibold">
                        {overlayOutcome.p.deckName} · {overlayOutcome.p.id}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-on-surface tracking-tight leading-tight mt-1.5">
                      {overlayOutcome.p.name.toUpperCase()}
                    </h2>
                    <div className="font-mono text-xs text-on-surface-muted mt-1 font-bold">
                      {formatPlayerCardMeta(overlayOutcome.p)}
                    </div>
                    <div className="flex items-center gap-2 pt-1 font-mono text-[10px] text-on-surface-muted">
                      <span>{overlayOutcome.p.country}</span>
                      <span>·</span>
                      <span>OVR {overlayOutcome.p.ovr}</span>
                    </div>
                  </div>
                </div>

                <div className="col-span-12 lg:col-span-4 flex flex-col justify-center lg:border-r border-outline/60 lg:pr-3">
                  <div className="font-mono text-[10px] text-on-surface-muted mb-1 uppercase tracking-wider">
                    {isSold ? 'ACQUIRED BY FRANCHISE' : 'DISPOSITION STATUS'}
                  </div>
                  {isSold && buyer ? (
                    <>
                      <div className="bg-surface border border-outline p-2.5 rounded flex items-center gap-2.5 relative overflow-hidden">
                        <TeamLogoBadge team={buyer} size="md" />
                        <div className="min-w-0">
                          <span className="font-display text-sm text-on-surface font-bold block leading-tight">
                            {buyer.name.toUpperCase()}
                          </span>
                          <span className="font-mono text-[10px] text-on-surface-muted font-semibold uppercase tracking-wider">
                            {buyer.slotLabel.toUpperCase()} · PADDLE {buyer.paddle}
                            {buyer.titleSubFranchise ? ` · ${buyer.titleSubFranchise}` : ''}
                          </span>
                        </div>
                        <div
                          className="absolute right-0 top-0 bottom-0 w-1.5"
                          style={{ backgroundColor: 'var(--color-primary)' }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between bg-surface/70 px-2.5 py-1 rounded border border-outline/50 font-mono text-[10px]">
                        <span className="text-on-surface">TEAM CODE:</span>
                        <span className="text-on-surface font-bold">{buyer.short}</span>
                      </div>
                    </>
                  ) : (
                    <div className="bg-surface border border-outline/40 p-2.5 rounded">
                      <span className="font-display text-sm text-on-surface-muted font-bold block">
                        NO BIDS PLACED
                      </span>
                      <span className="font-mono text-[10px] text-on-surface mt-1 block">
                        Returned to Unsold Pool
                      </span>
                    </div>
                  )}
                </div>

                <div className="col-span-12 lg:col-span-4 flex flex-col justify-center">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] text-on-surface-muted uppercase tracking-wider">
                      {isSold ? 'FINAL WINNING BID' : 'RESERVE BASE PRICE'}
                    </span>
                    <span className="font-mono text-[10px] bg-surface-raised px-1.5 py-0.5 text-on-surface-muted rounded border border-outline">
                      LOT CLOSED
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span
                      className={`font-mono text-4xl font-bold tracking-tight leading-none ${
                        isSold ? 'text-on-surface-muted text-glow-gold' : 'text-on-surface-muted'
                      }`}
                    >
                      ₹ {formatLakhs(finalPrice)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-2 font-mono text-[11px]">
                    <span className="text-on-surface">
                      BASE: {formatCurrency(overlayOutcome.p.base)}
                    </span>
                    {isSold && (
                      <>
                        <span className="text-on-surface-muted">|</span>
                        <span className="text-on-surface-muted font-bold bg-surface px-1.5 py-0.5 rounded border border-outline/30">
                          +{formatCurrency(jump)} ({mult}x)
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>

        <footer className="h-12 bg-surface border-t border-outline px-5 flex items-center justify-between z-30 font-mono text-xs text-on-surface">
          <div className="flex items-center gap-2 bg-surface px-2.5 py-1 rounded border border-outline">
            <CheckCircle2 className="w-3.5 h-3.5 text-on-surface-muted" />
            <span className="text-on-surface font-bold">
              {isSold ? 'SOLD AT HAMMER' : 'PASSED TO UNSOLD POOL'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {nextUp && (
              <div className="hidden md:flex items-center gap-2 bg-surface px-3 py-1 rounded border border-outline">
                <span className="text-on-surface-muted font-bold">ON DECK:</span>
                <span className="text-on-surface font-semibold">
                  {nextUp.name.toUpperCase()} ({formatPlayerCardMeta(nextUp)})
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setOverlayOutcome(null)}
              className="px-3 py-1 rounded bg-surface-raised hover:bg-surface-raised text-on-surface-muted font-bold"
            >
              Continue
            </button>
          </div>
        </footer>
      </div>
    );
  }

  // =========================================================================
  // 2. ARENA STAGE VIEW (Full-Stage Large Player Card for Back-Row Visibility)
  // =========================================================================
  if (arenaView === 'stage' && stageHold) {
    const stagePlayer = stageHold.player;
    const isLive = Boolean(lot);
    const isUrgent = lot ? remainingSec <= 15 : false;

    return (
      <div
        className="w-screen h-screen overflow-hidden flex flex-col bg-surface text-on-surface select-none"
        data-testid="arena-live"
      >
        <header className="bg-surface text-on-surface-muted flex justify-between items-center w-full px-3.5 py-1.5 border-b border-outline shrink-0 z-30 gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 bg-surface px-2 py-1 rounded border border-outline whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isLive ? 'bg-surface-raised' : connected ? 'bg-surface-raised' : 'bg-surface-raised'
                }`}
              />
              <span className="font-display text-xs uppercase tracking-wider text-on-surface-muted font-bold">
                IPL AUCTION // ARENA STAGE
              </span>
            </div>
            <div className="px-2 py-1 bg-surface-raised rounded border border-outline whitespace-nowrap">
              <span className="font-mono text-[10px] text-on-surface-muted uppercase tracking-wider">
                {CATEGORY_LABEL[stagePlayer.category]}
              </span>
            </div>
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2 py-1 rounded bg-surface border border-outline font-mono text-[10px] text-on-surface-muted">
              <span>{stagePlayer.id}</span>
              <span>·</span>
              <span className="text-on-surface-muted font-bold">
                OS {remainingOverseasSlots}/{totalOverseasCapacity}
              </span>
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2.5 bg-surface px-3.5 py-1 rounded border border-outline/40 whitespace-nowrap">
            {isLive ? (
              <>
                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-sm font-black tabular-nums ${
                    isUrgent ? 'text-on-surface-muted animate-pulse' : 'text-on-surface-muted'
                  }`}
                  data-testid="arena-countdown"
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>{formatClock(remainingSec)}</span>
                </span>
                <span className="text-on-surface-muted">|</span>
                <span
                  className="font-mono text-sm text-on-surface-muted font-extrabold tracking-wider tabular-nums"
                  data-testid="arena-price"
                >
                  ₹ {formatLakhs(lot!.price)}
                </span>
              </>
            ) : (
              <>
                <Terminal className="w-4 h-4 text-on-surface-muted shrink-0" />
                <span className="font-mono text-sm text-on-surface-muted font-extrabold tracking-wider">
                  {stagePlayer.id} // {stagePlayer.name.toUpperCase()}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className={`hidden sm:flex items-center gap-1 px-2 py-1 rounded border whitespace-nowrap ${
                connected
                  ? 'bg-live/10 border-live/40 text-live'
                  : 'bg-surface-raised/30 border-outline text-on-surface-muted'
              }`}
            >
              <Wifi className="w-3 h-3" />
              <span className="font-mono text-[10px] font-bold">
                {isLive ? 'LIVE' : stageHold.holdMode === 'sold' ? 'HOLD' : 'READY'}
              </span>
            </div>
            {headerControls}
          </div>
        </header>

        <main className="flex-1 min-h-0 p-2 sm:p-3 flex items-center justify-center overflow-hidden bg-surface">
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ containerType: 'size' }}
          >
            <div
              className="aspect-[16/9] max-w-full max-h-full"
              style={{ width: 'min(100cqw, calc(100cqh * 16 / 9))' }}
            >
              <StagePlayerCard
                player={stagePlayer}
                leaderShort={leader?.short ?? null}
                holdMode={stageHold.holdMode}
                outcomeTeamShort={stageHold.outcomeTeamShort}
                outcomePrice={stageHold.outcomePrice}
              />
            </div>
          </div>
        </main>
      </div>
    );
  }

  // =========================================================================
  // 2B. ARENA LIVE PRICE VIEW (Gamified Live Bid Price & Escalation Display)
  // =========================================================================
  if (arenaView === 'livePrice') {
    const isLive = Boolean(lot);

    return (
      <div
        className="w-screen h-screen overflow-hidden flex flex-col bg-background text-on-surface select-none"
        data-testid="arena-live-price-shell"
      >
        <header className="bg-surface text-on-surface-muted flex justify-between items-center w-full px-3.5 py-1.5 border-b border-outline shrink-0 z-30 gap-2">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="font-display text-xs uppercase tracking-wider text-on-surface-muted font-bold whitespace-nowrap">
              IPL AUCTION // LIVE PRICE
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[10px] text-on-surface-muted whitespace-nowrap">
              <span>{vm.counts.sold}/{vm.counts.playersTotal} Sold</span>
              <span aria-hidden="true">·</span>
              <span className="text-on-surface-muted font-bold">
                OS {remainingOverseasSlots}/{totalOverseasCapacity}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className={`hidden sm:flex items-center gap-1 px-2 py-1 rounded border whitespace-nowrap ${
                connected
                  ? 'bg-live/10 border-live/40 text-live'
                  : 'bg-surface-raised/30 border-outline text-on-surface-muted'
              }`}
            >
              <Wifi className="w-3 h-3" />
              <span className="font-mono text-[10px] font-bold">
                {isLive ? 'BIDDING LIVE' : 'STANDBY'}
              </span>
            </div>
            {headerControls}
          </div>
        </header>

        <ArenaLivePrice
          vm={vm}
          players={players}
          remainingSec={remainingSec}
          nowMs={nowMs}
          upcomingStrip={upcomingStrip}
        />
      </div>
    );
  }

  // =========================================================================
  // 3. USER-FACING DASHBOARD VIEW (Separate from Stage: Recent Sold + Decks + All Players Data + 11 Teams)
  // =========================================================================
  return (
    <div
      className="w-screen h-screen overflow-hidden flex flex-col bg-surface text-on-surface select-none"
      data-testid="arena-dashboard"
    >
      <header className="flex justify-between items-center w-full px-3.5 py-2 border-b border-outline bg-surface shrink-0 gap-2">
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <div className="flex items-center gap-1.5 bg-surface px-2 py-1 rounded border border-outline whitespace-nowrap shrink-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${connected ? 'bg-live' : 'bg-outline'}`}
              style={{ boxShadow: connected ? '0 0 8px var(--color-live)' : 'none' }}
            />
            <span className={`font-mono text-[10px] font-bold uppercase tracking-wider ${lot ? 'text-live' : 'text-on-surface-muted'}`}>
              {lot ? 'LOT LIVE' : connected ? 'ARENA' : 'SYNC'}
            </span>
          </div>
          <h1 className="font-display text-sm uppercase tracking-wider text-on-surface-muted font-bold whitespace-nowrap">
            IPL AUCTION // ARENA DASHBOARD
          </h1>
        </div>

        {lot ? (
          <button
            type="button"
            onClick={() => setArenaView('stage')}
            className="hidden lg:flex items-center gap-1.5 bg-primary/20 border border-outline px-2.5 py-1 rounded font-mono text-[11px] font-bold text-on-surface-muted whitespace-nowrap max-w-[360px] truncate"
          >
            <Radio className="w-3 h-3 shrink-0" />
            <span className="truncate">
              STAGE LIVE: {lot.p.name} · ₹{formatLakhs(lot.price)} · {formatClock(remainingSec)}
            </span>
          </button>
        ) : stageHold ? (
          <button
            type="button"
            onClick={() => setArenaView('stage')}
            className="hidden lg:flex items-center gap-1.5 bg-surface border border-outline hover:border-outline px-2.5 py-1 rounded font-mono text-[10px] text-on-surface whitespace-nowrap max-w-[320px] truncate"
          >
            <Tv className="w-3 h-3 text-on-surface-muted shrink-0" />
            <span className="truncate">
              STAGE HOLD: {stageHold.player.name}
            </span>
          </button>
        ) : null}

        <div className="flex items-center gap-2 shrink-0">{headerControls}</div>
      </header>

      {/* Most Recent Player Sold Spotlight + Stage & OS Summary */}
      <section className="w-full bg-surface border-b border-outline px-4 py-2 flex items-center justify-between gap-3 shrink-0 flex-wrap">
        {/* Most Recent Sale Banner */}
        <div
          className="flex items-center gap-2.5 bg-surface border border-outline/55 rounded-lg px-3 py-1.5 min-w-0 max-w-full lg:max-w-[480px]"
          data-testid="dashboard-recent-sold"
        >
          {vm.last ? (
            <>
              <div className="w-9 h-9 rounded border border-outline/60 overflow-hidden shrink-0 bg-surface">
                <PlayerPortrait
                  player={vm.last.p}
                  teamShort={recentOutcomeTeam?.short}
                  size="sm"
                  className="w-9 h-9"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase">
                  <span
                    className={`font-black ${
                      vm.last.t === 'SOLD' ? 'text-live' : 'text-on-surface-muted'
                    }`}
                  >
                    {vm.last.t === 'SOLD' ? '★ MOST RECENT SOLD' : 'MOST RECENT PASSED'}
                  </span>
                  <span className="text-on-surface-muted">· {vm.last.p.deckName}</span>
                </div>
                <div className="font-display text-xs font-extrabold text-on-surface truncate">
                  {vm.last.p.name}
                  {vm.last.t === 'SOLD' && recentOutcomeTeam && (
                    <span className="text-on-surface-muted font-mono text-[11px] ml-1.5">
                      → {recentOutcomeTeam.name} ({recentOutcomeTeam.short}
                      {recentOutcomeTeam.titleSubFranchise
                        ? ` · Sub: ${recentOutcomeTeam.titleSubFranchise.split(' · ')[0]}`
                        : ''}
                      ) · {formatCurrency(vm.last.price ?? vm.last.p.base)}
                    </span>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 font-mono text-[11px] text-on-surface">
              <Gavel className="w-4 h-4 text-on-surface-muted" />
              <span>No players sold yet — waiting for opening hammer</span>
            </div>
          )}
        </div>

        {/* Live Counts + Sub-Tab Switcher (Teams & Decks | All Players Data) */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="text-on-surface-muted font-bold">
              {vm.counts.titlesSold}/{vm.counts.titlesTotal} TITLES
            </span>
            <span className="text-on-surface-muted font-bold">
              {vm.counts.sold}/{vm.counts.playersTotal} SOLD
            </span>
            <span className="text-on-surface-muted font-bold">{vm.counts.unsold} UNSOLD</span>
            <span
              className="px-2 py-0.5 rounded bg-surface-raised/15 border border-outline/40 text-on-surface-muted font-bold flex items-center gap-1"
              data-testid="arena-overseas-counter"
            >
              <Globe2 className="w-3 h-3" />
              <span>OS {remainingOverseasSlots}/{totalOverseasCapacity}</span>
            </span>
          </div>

          <div className="flex items-center bg-surface p-0.5 rounded-lg border border-outline">
            <button
              type="button"
              onClick={() => setDashTab('teams')}
              data-testid="dash-subtab-teams"
              className={`px-2.5 py-1 rounded font-mono text-[10px] font-bold flex items-center gap-1 transition-colors ${
                dashTab === 'teams'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:text-on-surface'
              }`}
            >
              <BarChart3 className="w-3 h-3" />
              <span>{vm.teams.length} Teams &amp; Decks</span>
            </button>
            <button
              type="button"
              onClick={() => setDashTab('players')}
              data-testid="dash-subtab-players"
              className={`px-2.5 py-1 rounded font-mono text-[10px] font-bold flex items-center gap-1 transition-colors ${
                dashTab === 'players'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:text-on-surface'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>All Players Data ({players.length})</span>
            </button>
          </div>
        </div>
      </section>

      {/* Decks 0–7 Summary + On-Deck Strip */}
      <div
        className="w-full bg-surface border-b border-outline/70 px-4 py-1.5 flex items-center justify-between gap-3 overflow-x-auto shrink-0"
        data-testid="dashboard-decks-strip"
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-[10px] text-on-surface-muted font-bold uppercase mr-1">
            DECKS:
          </span>
          {vm.decks.map((d) => (
            <button
              key={d.deck}
              type="button"
              onClick={() => {
                setDashTab('players');
                setDashDeckFilter(d.deck);
              }}
              className={`px-2 py-0.5 rounded border font-mono text-[10px] transition-colors whitespace-nowrap ${
                dashTab === 'players' && dashDeckFilter === d.deck
                  ? 'bg-primary text-on-primary border-outline font-bold'
                  : 'bg-surface border-outline text-on-surface hover:border-outline'
              }`}
            >
              <span>D{d.deck} {d.name.split(' ')[0]}</span>
              <span className="ml-1 text-on-surface-muted font-bold">
                {d.sold}/{d.total}
              </span>
            </button>
          ))}
        </div>

        {upcomingStrip.length > 0 && (
          <div className="hidden xl:flex items-center gap-1.5 font-mono text-[10px] shrink-0">
            <span className="text-on-surface-muted font-bold">ON DECK:</span>
            {upcomingStrip.slice(0, 3).map((q, idx) => (
              <span
                key={q.id}
                className="px-2 py-0.5 rounded bg-surface border border-outline text-on-surface"
              >
                <strong className="text-on-surface-muted">#{idx + 1}</strong> {q.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {dashTab === 'teams' ? (
        /* 11-TEAM LEADERBOARD & SQUAD PROGRESS GRID */
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Leaderboard Criteria Progress & Two-Way Sorting Controls */}
          <div
            className="w-full bg-surface border-b border-outline px-3.5 py-2 flex items-center justify-between gap-2.5 flex-wrap shrink-0"
            data-testid="dashboard-leaderboard-controls"
          >
            <div className="flex items-center gap-2 flex-wrap font-mono text-[10px]">
              <span className="px-2 py-1 rounded bg-surface border border-outline text-on-surface-muted font-bold">
                RULE: {DASHBOARD_SQUAD_TARGET} PLAYERS · BAT {DASHBOARD_ROLE_QUOTAS.bat} | BOWL {DASHBOARD_ROLE_QUOTAS.bowl} | AR {DASHBOARD_ROLE_QUOTAS.ar} | WK {DASHBOARD_ROLE_QUOTAS.wk}
              </span>
              <span
                className={`px-2 py-1 rounded border font-bold ${
                  criteriaSummary.fullMetCount === criteriaSummary.totalTeams
                    ? 'bg-surface-raised/25 border-outline text-on-surface-muted'
                    : 'bg-surface border-outline/45 text-on-surface-muted'
                }`}
                data-testid="dashboard-criteria-counter"
              >
                {criteriaSummary.fullMetCount}/{criteriaSummary.totalTeams} TEAMS COMPLETE
              </span>
              <span className="hidden sm:inline-block px-2 py-1 rounded bg-surface border border-outline text-on-surface">
                {criteriaSummary.roleMetCount}/{criteriaSummary.totalTeams} ROLES MET
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10px]">
              <span className="text-on-surface-muted font-bold uppercase mr-0.5">SORT:</span>
              {(
                [
                  ['overall', 'Overall Score'],
                  ['pop', 'Popularity Avg'],
                  ['bat', 'Batting Avg'],
                  ['bowl', 'Bowling Avg'],
                ] as const
              ).map(([key, label]) => {
                const active = dashSortMetric === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleMetricSelect(key)}
                    aria-pressed={active}
                    data-testid={`dash-sort-${key}`}
                    className={`px-2.5 py-1 rounded border font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-primary text-on-primary border-outline'
                        : 'bg-surface text-on-surface border-outline hover:border-outline'
                    }`}
                  >
                    <span>{label}</span>
                    {active &&
                      (dashSortDir === 'desc' ? (
                        <ArrowDown className="w-3 h-3" />
                      ) : (
                        <ArrowUp className="w-3 h-3" />
                      ))}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  setDashSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
                }
                data-testid="dash-sort-direction"
                aria-label={
                  dashSortDir === 'desc'
                    ? 'Sorted Highest to Lowest. Click to sort Lowest to Highest'
                    : 'Sorted Lowest to Highest. Click to sort Highest to Lowest'
                }
                className="px-2.5 py-1 rounded border border-outline/60 bg-surface-raised/15 hover:bg-surface-raised/25 text-on-surface-muted font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                {dashSortDir === 'desc' ? (
                  <>
                    <ArrowDown className="w-3 h-3" />
                    <span>High → Low</span>
                  </>
                ) : (
                  <>
                    <ArrowUp className="w-3 h-3" />
                    <span>Low → High</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-y-auto custom-scroll p-2.5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-6 gap-2.5 content-start"
            data-testid="dashboard-teams-grid"
          >
            {sortedTeamMetrics.map((m, rankIdx) => {
              const t = m.team;
              return (
                <section
                  key={t.id}
                  data-testid={`dashboard-team-${t.id}`}
                  className="bg-surface border border-outline rounded-lg flex flex-col overflow-hidden h-[292px]"
                >
                  <div className="p-2 bg-surface border-b border-outline relative shrink-0 space-y-1.5">
                    <div
                      className="absolute left-0 top-0 bottom-0 w-1"
                      style={{ backgroundColor: 'var(--color-primary)' }}
                    />

                    {/* Team Identity + Rank + 12-Player & OS Counters */}
                    <div className="flex items-center justify-between gap-1.5 pl-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="px-1 py-0.5 rounded bg-surface border border-outline font-mono text-[9px] font-bold text-on-surface-muted tabular-nums shrink-0">
                          #{rankIdx + 1}
                        </span>
                        <TeamLogoBadge team={t} size="xs" />
                        <div className="min-w-0">
                          <h2 className="font-display text-xs font-bold text-on-surface truncate leading-tight">
                            {t.name}
                          </h2>
                          <div className="font-mono text-[9px] text-on-surface-muted flex items-center gap-1 truncate">
                            <span>{t.paddle}</span>
                            {t.titleSubFranchise ? (
                              <span className="text-on-surface-muted font-bold truncate">
                                · Sub: {t.titleSubFranchise.split(' · ')[0]}
                              </span>
                            ) : t.titleId ? (
                              <span className="text-on-surface-muted font-bold flex items-center gap-0.5">
                                · <Crown className="w-2.5 h-2.5" /> {t.short}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`font-mono text-[11px] font-bold tabular-nums ${
                            m.fullCriterionMet ? 'text-on-surface-muted' : 'text-on-surface-muted'
                          }`}
                        >
                          {m.squadCount}/{DASHBOARD_SQUAD_TARGET}
                        </div>
                        <div className="font-mono text-[9px] text-on-surface-muted tabular-nums">
                          OS {t.os}/{vm.cfg.os}
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar Directly Below Team Name */}
                    <div
                      className="pl-1 space-y-1"
                      data-testid={`team-progress-${t.id}`}
                    >
                      <div className="flex items-center justify-between gap-1.5 font-mono text-[9px]">
                        <span
                          className={`truncate font-semibold ${
                            m.fullCriterionMet
                              ? 'text-on-surface-muted'
                              : m.roleCriterionMet
                                ? 'text-on-surface-muted'
                                : 'text-on-surface'
                          }`}
                          title={m.missingSummary}
                        >
                          {m.missingSummary}
                        </span>
                        <span className="text-on-surface-muted font-bold tabular-nums shrink-0">
                          {m.progressPct}%
                        </span>
                      </div>
                      <div
                        className="w-full h-1.5 rounded-full bg-surface border border-outline/70 overflow-hidden"
                        role="progressbar"
                        aria-label={`${t.name} 12-player progress`}
                        aria-valuenow={m.squadCount}
                        aria-valuemin={0}
                        aria-valuemax={DASHBOARD_SQUAD_TARGET}
                      >
                        <div
                          className={`h-full transition-all duration-300 ${
                            m.fullCriterionMet
                              ? 'bg-surface-raised'
                              : m.squadCount > 0
                                ? 'bg-primary'
                                : 'bg-surface-raised/40'
                          }`}
                          style={{ width: `${m.progressPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Live Squad Composition Breakdown: BAT | BOWL | AR | WK */}
                    <div
                      className="pl-1 flex items-center justify-between gap-1 font-mono text-[9px]"
                      data-testid={`team-roles-${t.id}`}
                    >
                      {(
                        [
                          ['BAT', m.roles.bat, DASHBOARD_ROLE_QUOTAS.bat],
                          ['BOWL', m.roles.bowl, DASHBOARD_ROLE_QUOTAS.bowl],
                          ['AR', m.roles.ar, DASHBOARD_ROLE_QUOTAS.ar],
                          ['WK', m.roles.wk, DASHBOARD_ROLE_QUOTAS.wk],
                        ] as const
                      ).map(([code, count, req]) => {
                        const met = count >= req;
                        return (
                          <span
                            key={code}
                            title={`${code}: ${count} bought (mandatory min ${req})`}
                            className={`flex-1 text-center px-1 py-0.5 rounded border tabular-nums font-bold ${
                              met
                                ? 'bg-surface-raised/20 border-outline/60 text-on-surface-muted'
                                : 'bg-surface border-outline text-on-surface-muted'
                            }`}
                          >
                            {code}: {count}
                          </span>
                        );
                      })}
                      {m.fullCriterionMet && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-on-surface-muted shrink-0" />
                      )}
                    </div>

                    {/* Team Average Ratings & Composite Overall Score */}
                    <div
                      className="pl-1 grid grid-cols-4 gap-1 font-mono text-[9px]"
                      data-testid={`team-ratings-${t.id}`}
                    >
                      {(
                        [
                          ['overall', 'OVR', m.overallScore],
                          ['pop', 'POP', m.popAvg],
                          ['bat', 'BAT', m.batAvg],
                          ['bowl', 'BOWL', m.bowlAvg],
                        ] as const
                      ).map(([metricKey, label, value]) => {
                        const active = dashSortMetric === metricKey;
                        return (
                          <div
                            key={metricKey}
                            className={`rounded border px-1 py-0.5 text-center tabular-nums ${
                              active
                                ? 'bg-primary/15 border-outline/80 text-on-surface-muted'
                                : 'bg-surface/90 border-outline/70 text-on-surface'
                            }`}
                          >
                            <span className="block text-[8px] opacity-80 leading-none">
                              {label}
                            </span>
                            <span className="font-bold text-[10px] leading-tight">
                              {formatRatingAvg(value)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto custom-scroll p-2 space-y-1.5">
                    {t.squad.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-2 font-mono text-[10px] text-on-surface-muted">
                        <span>No players acquired yet</span>
                        <span className="text-[9px] opacity-75 mt-0.5">
                          {t.titleId
                            ? `Franchise: ${t.name}${t.titleSubFranchise ? ` (${t.titleSubFranchise.split(' · ')[0]})` : ''}`
                            : 'Awaiting Franchise & Player signings'}
                        </span>
                      </div>
                    ) : (
                      t.squad.map((p) => (
                        <div
                          key={p.id}
                          className="bg-surface/80 border border-outline rounded px-2.5 py-1.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <PlayerTeamLogoPill teamShort={t.short} teamName={t.name} size="sm" />
                            <div className="min-w-0">
                              <div className="font-display text-xs font-bold text-on-surface truncate">
                                {p.name}
                              </div>
                              <div className="font-mono text-[10px] text-on-surface-muted truncate">
                                {formatPlayerCardMeta(p)}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-[11px] font-bold text-on-surface-muted shrink-0">
                            {formatCurrency(p.price)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </main>
      ) : (
        /* ALL PLAYERS & DECKS DATA TABLE */
        <main
          className="flex-1 flex flex-col min-h-0 overflow-hidden p-3 gap-2.5"
          data-testid="dashboard-all-players"
        >
          <div className="bg-surface border border-outline rounded-lg px-3 py-2 flex items-center justify-between gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setDashDeckFilter('ALL')}
                className={`px-2 py-1 rounded font-mono text-[10px] font-bold border ${
                  dashDeckFilter === 'ALL'
                    ? 'bg-primary text-on-primary border-outline'
                    : 'bg-surface text-on-surface border-outline'
                }`}
              >
                All ({players.length})
              </button>
              {vm.decks.map((d) => (
                <button
                  key={d.deck}
                  type="button"
                  onClick={() => setDashDeckFilter(d.deck)}
                  className={`px-2 py-1 rounded font-mono text-[10px] font-bold border ${
                    dashDeckFilter === d.deck
                      ? 'bg-primary text-on-primary border-outline'
                      : 'bg-surface text-on-surface border-outline'
                  }`}
                >
                  D{d.deck}: {d.name} ({d.sold}/{d.total})
                </button>
              ))}
            </div>

            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 text-on-surface-muted absolute left-2.5 top-2 pointer-events-none" />
              <input
                type="text"
                value={dashQuery}
                onChange={(e) => setDashQuery(e.target.value)}
                placeholder="Search player, role, deck, team..."
                aria-label="Filter all players data"
                className="w-full bg-surface border border-outline rounded pl-8 pr-2.5 py-1 text-xs text-on-surface placeholder:text-on-surface-muted font-mono focus:outline-none focus:border-outline"
              />
            </div>
          </div>

          <div className="flex-1 bg-surface border border-outline rounded-lg overflow-auto custom-scroll">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead className="sticky top-0 bg-surface border-b border-outline text-[10px] text-on-surface-muted z-10">
                <tr>
                  <th className="py-2 px-3">LOT</th>
                  <th className="py-2 px-3">PLAYER / FRANCHISE</th>
                  <th className="py-2 px-3">DECK</th>
                  <th className="py-2 px-3">ROLE</th>
                  <th className="py-2 px-3">ORIGIN</th>
                  <th className="py-2 px-3 text-center">OVR</th>
                  <th className="py-2 px-3 text-right">BASE</th>
                  <th className="py-2 px-3 text-center">STATUS</th>
                  <th className="py-2 px-3 text-right">TEAM / PRICE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/50">
                {filteredDashboardPlayers.map((p) => {
                  const st = vm.status[p.id];
                  const isLiveLot = lot?.p.id === p.id;
                  const owner = ownershipByLotId.get(p.id);
                  return (
                    <tr key={p.id} className="hover:bg-surface transition-colors">
                      <td className="py-1.5 px-3 text-on-surface-muted">{p.id}</td>
                      <td className="py-1.5 px-3">
                        <span className="font-display font-bold text-on-surface">
                          {p.name}
                        </span>
                        {p.titleTheme?.subFranchise && (
                          <span className="ml-1.5 text-[10px] text-on-surface-muted">
                            ({p.titleTheme.subFranchise})
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 px-3 text-on-surface">
                        D{p.deck} · {p.deckName}
                      </td>
                      <td className="py-1.5 px-3 text-on-surface">
                        {p.isTitle ? 'Franchise Title' : formatRole(p.role)}
                      </td>
                      <td className="py-1.5 px-3">
                        <span
                          className={`px-1.5 py-0.2 rounded border text-[10px] ${
                            p.os
                              ? 'bg-surface-raised/15 border-outline/50 text-on-surface-muted'
                              : 'bg-surface border-outline text-on-surface-muted'
                          }`}
                        >
                          {p.os ? `OS (${p.cc})` : p.cc}
                        </span>
                      </td>
                      <td className="py-1.5 px-3 text-center text-on-surface-muted font-bold">{p.ovr}</td>
                      <td className="py-1.5 px-3 text-right text-on-surface">
                        {formatCurrency(p.base)}
                      </td>
                      <td className="py-1.5 px-3 text-center">
                        {isLiveLot ? (
                          <span className="px-2 py-0.5 rounded bg-live/10 border border-live/40 text-live text-[10px] font-bold">
                            LIVE
                          </span>
                        ) : st === 'sold' ? (
                          <span className="px-2 py-0.5 rounded bg-live/10 border border-live/40 text-live text-[10px] font-bold">
                            SOLD
                          </span>
                        ) : st === 'unsold' ? (
                          <span className="px-2 py-0.5 rounded bg-surface-raised/30 border border-outline/50 text-on-surface-muted text-[10px] font-bold">
                            UNSOLD
                          </span>
                        ) : (
                          <span className="text-on-surface-muted text-[10px]">PENDING</span>
                        )}
                      </td>
                      <td className="py-1.5 px-3 text-right">
                        {owner ? (
                          <span className="font-bold text-on-surface-muted">
                            {owner.teamShort} · {formatCurrency(owner.price)}
                          </span>
                        ) : (
                          <span className="text-on-surface-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </main>
      )}

      <footer className="h-9 bg-surface border-t border-outline px-5 flex items-center justify-between shrink-0 font-mono text-[11px] text-on-surface">
        <div className="flex items-center gap-2">
          <Verified className="w-3.5 h-3.5 text-on-surface-muted" />
          <span className="text-on-surface font-semibold">
            {connected ? 'ARENA DASHBOARD LIVE' : 'RECONNECTING'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-on-surface-muted font-bold">
            MANUAL FUNDS MODE · DASHBOARD &amp; STAGE SEPARATED
          </span>
          <span className="bg-surface px-2 py-0.5 rounded border border-outline text-on-surface-muted font-bold">
            CLUB EVENT EDITION
          </span>
        </div>
      </footer>
    </div>
  );
}
