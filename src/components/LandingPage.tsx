import { useState } from 'react';
import {
  BookOpen,
  Gavel,
  KeyRound,
  Lock,
  LogIn,
  Rocket,
  Share2,
  ShieldCheck,
  Tv,
  Users,
  Wifi,
} from 'lucide-react';
import type { AuctionViewModel } from '../auction/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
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
      {/* Keep the operator dashboard shortcut hidden until host authentication succeeds. */}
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

          {isHostAuthenticated && (
            <button
              type="button"
              onClick={onNavigateOperator}
              data-testid="landing-tab-dashboard"
              className="hidden lg:flex px-3 py-1 rounded font-mono text-[11px] font-bold items-center gap-1.5 transition-colors whitespace-nowrap text-on-surface-muted hover:text-on-surface"
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
          )}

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

        {/* Right actions: session shortcuts and Share */}
        <div className="flex items-center gap-1.5 shrink-0">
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

            <section className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4" aria-label="Operator responsibilities">
              <article className="bg-surface-raised/45 border border-primary/35 rounded-md p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <div>
                    <p className="font-mono text-[10px] font-bold tracking-widest text-primary">MAIN OPERATOR</p>
                    <h2 className="font-display text-base font-bold text-on-surface">Full Auction Control</h2>
                  </div>
                </div>
                <ol className="space-y-2">
                  <li className="flex items-start gap-3 rounded border border-outline/70 bg-background p-3">
                    <span className="font-mono text-xs font-extrabold text-primary">01</span>
                    <span className="text-sm leading-relaxed text-on-surface-muted">
                      <strong className="text-on-surface">Sign in as Host.</strong> Use the authorized Google account or local Host PIN. Only this login can open the Dashboard.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded border border-outline/70 bg-background p-3">
                    <span className="font-mono text-xs font-extrabold text-primary">02</span>
                    <span className="text-sm leading-relaxed text-on-surface-muted">
                      <strong className="text-on-surface">Prepare event access.</strong> Issue the 11 team room tokens and separate Display and Bids sub-operator PINs.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded border border-outline/70 bg-background p-3">
                    <span className="font-mono text-xs font-extrabold text-primary">03</span>
                    <span className="text-sm leading-relaxed text-on-surface-muted">
                      <strong className="text-on-surface">Run the auction.</strong> Queue and call lots, supervise bids, and manage sold/unsold outcomes and squad rules.
                    </span>
                  </li>
                </ol>
              </article>

              <article className="bg-surface-raised/45 border border-outline rounded-md p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <div>
                    <p className="font-mono text-[10px] font-bold tracking-widest text-primary">SERVER SUB-OPERATOR</p>
                    <h2 className="font-display text-base font-bold text-on-surface">PIN-Limited Event Access</h2>
                  </div>
                </div>
                <ol className="space-y-2">
                  <li className="flex items-start gap-3 rounded border border-outline/70 bg-background p-3">
                    <span className="font-mono text-xs font-extrabold text-primary">01</span>
                    <span className="text-sm leading-relaxed text-on-surface-muted">
                      <strong className="text-on-surface">Use the assigned PIN.</strong> The Main Operator provides a separate PIN for the Display or Bids role.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded border border-outline/70 bg-background p-3">
                    <span className="font-mono text-xs font-extrabold text-primary">02</span>
                    <span className="text-sm leading-relaxed text-on-surface-muted">
                      <strong className="text-on-surface">Operate the assigned console.</strong> Display is read-only; Bids records incoming team bids and can view Arena 1.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded border border-error/35 bg-background p-3">
                    <span className="font-mono text-xs font-extrabold text-error">03</span>
                    <span className="text-sm leading-relaxed text-on-surface-muted">
                      <strong className="text-on-surface">Stay within role permissions.</strong> Sub-operator PINs never unlock the Main Operator Dashboard, event setup, or ledger reset.
                    </span>
                  </li>
                </ol>
              </article>
            </section>

            <section className="bg-surface border border-outline rounded-md p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="font-mono text-[10px] font-bold tracking-widest text-primary">QUICK GUIDE</p>
                  <h2 className="font-display text-lg font-bold text-on-surface">From Setup to Live Bidding</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTab('host');
                    setHostSubTab('deploy');
                  }}
                  className="px-2.5 py-1.5 rounded border border-outline text-on-surface-muted font-mono text-[10px] font-bold flex items-center gap-1.5"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Deployment Guide</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {[
                  {
                    step: '01',
                    title: 'Host prepares access',
                    text: 'Sign in, issue team tokens, and give event staff their role-specific PINs.',
                  },
                  {
                    step: '02',
                    title: 'Teams join privately',
                    text: 'Each team opens Join a Room and enters its own token to access the bidder console.',
                  },
                  {
                    step: '03',
                    title: 'Run the live room',
                    text: 'Keep Arena on the display, use Bids Desk only for assigned bid entry, and manage the auction from Dashboard.',
                  },
                ].map((item) => (
                  <div key={item.step} className="rounded border border-outline/70 bg-surface-raised/40 p-3">
                    <span className="font-mono text-[10px] font-bold text-primary">{item.step} / GUIDE</span>
                    <h3 className="mt-1 font-display text-sm font-bold text-on-surface">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-on-surface-muted">{item.text}</p>
                  </div>
                ))}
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
