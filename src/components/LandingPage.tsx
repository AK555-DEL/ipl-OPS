import { useState } from 'react';
import {
  BookOpen,
  Code2,
  Crown,
  Gavel,
  KeyRound,
  Lock,
  LogIn,
  Rocket,
  Share2,
  ShieldCheck,
  Sparkles,
  Tv,
  Users,
  Wifi,
} from 'lucide-react';
import type { AuctionViewModel } from '../auction/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { GlobalSoundControl } from './GlobalSoundControl.tsx';
import { HostLoginPanel } from './HostLoginPanel.tsx';
import { DeployPanel } from './DeployPanel.tsx';

export type LandingTab = 'overview' | 'host';
export type HostSubTab = 'login' | 'deploy';

interface LandingPageProps {
  vm: AuctionViewModel;
  connected: boolean;
  initialTab?: LandingTab;
  onOpenJoinRoom: () => void;
  onOpenSubOpPin: () => void;
  onNavigateOperator: () => void;
  onNavigateArena: () => void;
  onNavigateBidsOp: () => void;
  onNavigateBid: () => void;
  onOpenShare: () => void;
  onToast: (msg: string) => void;
}

const PROJECT_RULE_CODE = `// src/auction/engine.ts — Deterministic Club Auction Rules
export const CFG = {
  teams: 11,              // 11 Club Teams, Manual Funds Mode
  titles: 11,             // Includes LSG (Lucknow Super Giants) & Deccan Chargers
  min: 18, max: 25,       // Squad bounds + Max 8 Overseas (11x8 = 88)
  minBowlers: 4,          // Mandatory >= 4 Bowlers per team
  minWicketkeepers: 1,    // Mandatory >= 1 Wicketkeeper per team
};

// Server verifies Host-issued Token before every remote bid:
const teamId = resolveTeamIdByToken(tokenStore.teamTokens, req.headers['x-team-token']);
if (!teamId || teamId !== body.team) return res.status(403).end();`;

export function LandingPage({
  vm,
  connected,
  initialTab = 'overview',
  onOpenJoinRoom,
  onOpenSubOpPin,
  onNavigateOperator,
  onNavigateArena,
  onNavigateBidsOp,
  onNavigateBid,
  onOpenShare,
  onToast,
}: LandingPageProps) {
  const { hostStatus, hostToken, subOpRole, bidderTeamId, bidderToken } = useAuth();
  const [tab, setTab] = useState<LandingTab>(initialTab);
  const [hostSubTab, setHostSubTab] = useState<HostSubTab>('login');

  const isHostAuthenticated = Boolean(hostToken && hostStatus.hostLoggedIn);
  const joinedTeam = bidderTeamId ? vm.teams.find((t) => t.id === bidderTeamId) : null;

  return (
    <div
      className="w-screen h-screen overflow-hidden flex flex-col bg-surface text-on-surface"
      data-testid="landing-page"
    >
      {/* Compact Laptop-First Navigation Header (No Dashboard or Unauthenticated Operator bypass) */}
      <header className="h-12 bg-surface border-b border-outline px-3.5 flex items-center justify-between gap-2 shrink-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded border border-primary/40 bg-primary/10 flex items-center justify-center shrink-0">
              <Gavel className="w-4 h-4 text-primary" />
            </div>
            <span className="font-display text-sm font-extrabold uppercase tracking-wider text-on-surface whitespace-nowrap">
              IPL Auction Ops
            </span>
          </div>
          <div
            className={`hidden sm:flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[10px] whitespace-nowrap ${
              connected
                ? 'bg-live/10 border-live/40 text-live'
                : 'bg-surface-raised/30 border-outline/50 text-on-surface-muted'
            }`}
          >
            <Wifi className="w-3 h-3" />
            <span>{connected ? `${vm.preset} · LIVE` : 'SYNCING'}</span>
          </div>
        </div>

        {/* Primary navigation keeps host access protected while exposing the main destinations. */}
        <nav
          className="flex items-center bg-surface p-0.5 rounded-lg border border-outline gap-0.5 shrink-0"
          aria-label="Landing sections"
        >
          <button
            type="button"
            onClick={() => setTab('overview')}
            data-testid="landing-tab-overview"
            className={`px-3 py-1 rounded font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'overview'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface hover:text-on-surface'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Overview &amp; Guide</span>
          </button>

          <button
            type="button"
            onClick={onNavigateOperator}
            data-testid="landing-tab-dashboard"
            className="hidden lg:flex px-3 py-1 rounded font-mono text-[11px] font-bold items-center gap-1.5 transition-colors whitespace-nowrap text-on-surface-muted hover:text-on-surface"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('host');
              setHostSubTab('login');
            }}
            data-testid="landing-tab-host"
            className={`px-3 py-1 rounded font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'host' && hostSubTab === 'login'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface hover:text-on-surface'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="lg:hidden">Host</span>
            <span className="hidden lg:inline">Host Login</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('host');
              setHostSubTab('deploy');
            }}
            data-testid="landing-tab-deploy"
            className={`hidden lg:flex px-3 py-1 rounded font-mono text-[11px] font-bold items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'host' && hostSubTab === 'deploy'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Deploy</span>
          </button>
        </nav>

        {/* Right Actions: Sound, active-session shortcuts, and Share */}
        <div className="flex items-center gap-1.5 shrink-0">
          <GlobalSoundControl compact />

          <button
            type="button"
            onClick={onOpenJoinRoom}
            data-testid="header-join-room-btn"
            className="hidden lg:flex px-2.5 py-1 rounded bg-primary text-on-primary border border-primary font-mono text-[11px] font-bold items-center gap-1 whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Join a Room</span>
          </button>

          {subOpRole ? (
            <button
              type="button"
              onClick={() => (subOpRole === 'bids' ? onNavigateBidsOp() : onNavigateArena())}
              data-testid="resume-subop-btn"
              className="px-2.5 py-1 rounded bg-surface hover:border-outline text-on-surface-muted border border-outline/60 font-mono text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
            >
              {subOpRole === 'bids' ? <Gavel className="w-3.5 h-3.5" /> : <Tv className="w-3.5 h-3.5" />}
              <span>{subOpRole === 'bids' ? 'Bids Desk' : 'Arena 1'}</span>
            </button>
          ) : null}

          {bidderToken && joinedTeam ? (
            <button
              type="button"
              onClick={onNavigateBid}
              data-testid="resume-bid-btn"
              className="px-2.5 py-1 rounded bg-surface-raised hover:bg-surface-raised/90 text-on-surface border border-outline font-mono text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap"
            >
              <Gavel className="w-3.5 h-3.5" />
              <span>Bid ({joinedTeam.short})</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onOpenShare}
            className="hidden md:flex px-2 py-1 rounded border border-outline bg-surface hover:border-outline text-on-surface-muted font-mono text-[11px] items-center gap-1 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
        </div>
      </header>

      {/* Scrollable Body sized cleanly for 1280x720 & 1366x768 laptops */}
      <main className="flex-1 min-h-0 overflow-y-auto custom-scroll p-4 sm:p-6">
        {tab === 'overview' && (
          <div className="max-w-[1900px] mx-auto space-y-5" data-testid="landing-overview-panel">
            {/* 1. WELCOME & TOKEN ENTRY HERO */}
            <section className="bg-surface border border-primary/25 rounded-md p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-1 rounded bg-primary/10 border border-primary/30 font-mono text-[10px] font-bold text-primary uppercase">
                    WELCOME TO IPL CLUB AUCTION OPS
                  </span>
                  <span className="px-2 py-1 rounded bg-surface-raised/50 border border-outline/40 font-mono text-[10px] font-bold text-on-surface-muted">
                    11 TEAMS · 11 TITLES · TOKEN-GATED BIDDING
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface leading-[1.05] tracking-tight">
                  Live Club Cricket Auction Command Center
                </h1>
                <p className="font-sans text-sm sm:text-base text-on-surface-muted leading-relaxed max-w-xl">
                  The host issues private room tokens and curates the player queue. Each team then
                  bids live from its own laptop or phone while the arena stays in sync.
                </p>
              </div>

              <div className="flex flex-col gap-2 shrink-0 w-full md:w-72">
                <button
                  type="button"
                  onClick={onOpenJoinRoom}
                  data-testid="hero-join-bid-btn"
                  className="w-full min-h-12 px-4 rounded-sm bg-primary hover:bg-primary/90 text-on-primary font-mono text-sm font-extrabold flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Join the Bid (Enter Token)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSubOpPin}
                  data-testid="hero-subop-pin-btn"
                  className="w-full min-h-12 px-4 rounded-sm border border-outline bg-surface-raised hover:bg-surface-raised/80 text-on-surface font-mono text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-on-surface-muted" />
                  <span>Sub-Operator PIN (Arena / Bids)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('host');
                    setHostSubTab('login');
                  }}
                  data-testid="hero-host-btn"
                  className="w-full min-h-12 px-4 rounded-sm border border-outline bg-surface hover:bg-surface-raised text-on-surface font-mono text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isHostAuthenticated ? 'Host Desk & PINs' : 'Main Operator Login'}</span>
                </button>
              </div>
            </section>

            {/* 2. WHY WE DO THIS PROJECT & WHAT IT IS ABOUT */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-surface-raised/45 border border-outline/70 rounded-md p-4 space-y-2">
                <div className="flex items-center gap-2 text-on-surface font-display text-sm font-bold">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Why We Built This Project</span>
                </div>
                <p className="font-sans text-sm text-on-surface-muted leading-relaxed">
                  Live college &amp; club IPL auctions break down when run on spreadsheets: missed
                  bids, role-quota mistakes, and unauthorized tabs. This app gives every table a
                  deterministic, sub-50ms synchronized auction room while clubs handle funds manually.
                </p>
              </div>

              <div className="bg-surface-raised/45 border border-outline/70 rounded-md p-4 space-y-2">
                <div className="flex items-center gap-2 text-on-surface font-display text-sm font-bold">
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  <span>Multi-Laptop Event Split</span>
                </div>
                <p className="font-sans text-sm text-on-surface-muted leading-relaxed">
                  Runs cleanly across 3 operator laptops + 11 team consoles: Main Operator queues
                  &amp; releases lots, Display Operator PIN opens Arena 1, and Bids Operator PIN
                  enters incoming live bids into Arena 1.
                </p>
              </div>

              <div className="bg-surface-raised/45 border border-outline/70 rounded-md p-4 space-y-2">
                <div className="flex items-center gap-2 text-on-surface font-display text-sm font-bold">
                  <Users className="w-3.5 h-3.5 text-on-surface-muted shrink-0" />
                  <span>PIN &amp; Token Squad Rules</span>
                </div>
                <ul className="font-mono text-xs text-on-surface-muted space-y-1">
                  <li>• Sub-Op PINs: Display (/arena) &amp; Bids (/bids-op)</li>
                  <li>• Team Tokens: Private /bid for T01–T11</li>
                  <li>• Min 4 Bowlers · Min 1 WK · 88/88 OS Cap (8/team)</li>
                </ul>
              </div>
            </section>

            {/* 3. PROJECT ARCHITECTURE & ENGINE CODE */}
            <section className="bg-surface border border-outline rounded-md p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-outline pb-3">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-primary" />
                  <h2 className="font-display text-lg font-bold text-on-surface">
                    Inside the Auction Engine (Event-Sourced Code &amp; Security)
                  </h2>
                </div>
                <span className="font-mono text-[10px] text-on-surface-muted">
                  TYPESCRIPT · NODE SSE · DETERMINISTIC LEDGER
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-7 bg-background rounded-sm p-4">
                  <pre className="font-mono text-xs leading-relaxed text-on-surface-muted overflow-x-auto">
                    {PROJECT_RULE_CODE}
                  </pre>
                </div>

                <div className="lg:col-span-5 space-y-3 font-sans text-sm text-on-surface leading-relaxed">
                  <p>
                    <strong className="text-on-surface-muted">Automatic Quota Reservation:</strong> Every
                    bid preserves mandatory squad slots for minimum{' '}
                    <strong className="text-on-surface-muted">4 Bowlers</strong>, minimum{' '}
                    <strong className="text-on-surface-muted">1 Wicketkeeper</strong>, and max 8 Overseas
                    players per franchise, with manual fund tracking.
                  </p>
                  <p>
                    <strong className="text-on-surface-muted">Strict Role Isolation:</strong> Public users
                    can only join a team bidding console via a valid Host-issued token. Operator
                    controls and deployment tools stay isolated inside the{' '}
                    <button
                      type="button"
                      onClick={() => setTab('host')}
                      className="text-on-surface-muted underline font-semibold"
                    >
                      Host section
                    </button>
                    .
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === 'host' && (
          <div className="max-w-[1900px] mx-auto space-y-2.5" data-testid="landing-host-section">
            {/* Separate Sub-Tabs inside Host Section: Host Login & Tokens vs Deployment */}
            <div className="bg-surface border border-outline rounded-xl px-3.5 py-2 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-on-surface-muted" />
                <span className="font-display text-sm font-bold text-on-surface">
                  Host Command &amp; Deployment Area
                </span>
                <span className="hidden md:inline font-mono text-[10px] text-on-surface-muted">
                  Host Auth &amp; Deployment Runbooks are kept in separate tabs
                </span>
              </div>

              <div
                className="flex items-center bg-surface p-0.5 rounded-lg border border-outline gap-1"
                role="tablist"
                aria-label="Host section tabs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={hostSubTab === 'login'}
                  onClick={() => setHostSubTab('login')}
                  data-testid="host-subtab-login"
                  className={`px-3 py-1 rounded font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors ${
                    hostSubTab === 'login'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface hover:text-on-surface'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Host Login &amp; Tokens</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={hostSubTab === 'deploy'}
                  onClick={() => setHostSubTab('deploy')}
                  data-testid="host-subtab-deploy"
                  className={`px-3 py-1 rounded font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors ${
                    hostSubTab === 'deploy'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface hover:text-on-surface'
                  }`}
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Deployment</span>
                </button>
              </div>
            </div>

            {hostSubTab === 'login' ? (
              <div data-testid="landing-login-panel">
                <HostLoginPanel
                  vm={vm}
                  onNavigateOperator={onNavigateOperator}
                  onNavigateDeploy={() => setHostSubTab('deploy')}
                  onToast={onToast}
                />
              </div>
            ) : (
              <div data-testid="landing-deploy-panel">
                <DeployPanel
                  vm={vm}
                  onNavigateLogin={() => setHostSubTab('login')}
                  onToast={onToast}
                />
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="h-8 bg-surface border-t border-outline px-4 flex items-center justify-between shrink-0 font-mono text-[10px] text-on-surface-muted">
        <span>
          {isHostAuthenticated
            ? `Host Active (${hostStatus.hostName}) · 11 Room Tokens Issued`
            : 'Participants: Click "Join a Room" & Enter Your Team Token'}
        </span>
        <span className="text-on-surface-muted">
          MIN {vm.cfg.minBowlers} BOWLERS · MIN {vm.cfg.minWicketkeepers} WICKETKEEPER
        </span>
      </footer>
    </div>
  );
}
