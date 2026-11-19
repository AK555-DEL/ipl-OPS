import { useMemo, useState } from 'react';
import { Info, Lock, Search } from 'lucide-react';
import type { AuctionViewModel, CommandBody, TeamView } from '../auction/types.ts';
import { formatCurrency, formatPlayerCardMeta, formatRole } from '../auction/engine.ts';
import { getInitials } from '../lib/playerMedia.ts';
import { PlayerTeamLogoPill, TeamLogoBadge } from './TeamLogoBadge.tsx';

interface OperatorSquadsProps {
  vm: AuctionViewModel;
  busy: boolean;
  onSend: (cmd: CommandBody) => Promise<boolean>;
}

export function OperatorSquads({ vm, busy, onSend }: OperatorSquadsProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>(vm.teams[0]?.id ?? 't1');
  const [filterText, setFilterText] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [pendingRelease, setPendingRelease] = useState<{
    team: TeamView;
    pid: string;
    name: string;
    price: number;
  } | null>(null);

  const selectedTeam = vm.teams.find((t) => t.id === selectedTeamId) ?? vm.teams[0];

  const rankedTeams = useMemo(
    () => [...vm.teams].sort((a, b) => b.n - a.n || b.os - a.os || a.name.localeCompare(b.name)),
    [vm.teams]
  );

  const filteredSquad = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return selectedTeam.squad.filter((p) => {
      const normalizedRole = formatRole(p.role);
      if (roleFilter !== 'ALL' && normalizedRole !== roleFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        normalizedRole.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        String(p.jersey).includes(q)
      );
    });
  }, [selectedTeam.squad, filterText, roleFilter]);

  const avgSquadUtil = useMemo(() => {
    const totalSlots = vm.teams.reduce((a, t) => a + t.n, 0);
    return ((totalSlots / (vm.teams.length * vm.cfg.max)) * 100).toFixed(1);
  }, [vm.teams, vm.cfg.max]);

  const overseasRemaining = useMemo(() => {
    const used = vm.teams.reduce((a, t) => a + t.os, 0);
    return vm.teams.length * vm.cfg.os - used;
  }, [vm.teams, vm.cfg.os]);

  const confirmRelease = async () => {
    if (!pendingRelease) return;
    const ok = await onSend({
      type: 'release',
      team: pendingRelease.team.id,
      pid: pendingRelease.pid,
    });
    if (ok) setPendingRelease(null);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-surface">
      {/* FRANCHISE SELECTOR BAR */}
      <section className="w-full bg-surface border-b border-outline px-3 py-1.5 shrink-0">
        <div className="grid grid-cols-4 sm:grid-cols-6 xl:grid-cols-11 gap-1.5">
          {vm.teams.map((t) => {
            const active = t.id === selectedTeam.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTeamId(t.id)}
                className={`flex items-center justify-between gap-1 px-2 py-1 rounded transition-colors min-w-0 ${
                  active
                    ? 'bg-primary/10 border-2 border-primary text-primary bidder-active-ring'
                    : 'bg-surface border border-outline hover:border-outline text-on-surface'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  />
                  <span className="font-mono text-[11px] font-bold text-on-surface truncate">
                    {t.short}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-on-surface-muted shrink-0">
                  {t.n}/{vm.cfg.max}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SPLIT MODULAR GRID */}
      <div className="flex-1 grid grid-cols-12 overflow-hidden divide-x divide-outline min-h-0">
        {/* PANEL A: ACTIVE SQUAD ROSTER TABLE (7 Cols) */}
        <section className="col-span-12 lg:col-span-7 flex flex-col h-full overflow-hidden bg-surface min-h-0">
          <div className="px-4 py-2.5 bg-surface border-b border-outline shrink-0 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <TeamLogoBadge team={selectedTeam} size="sm" className="w-9 h-9" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-on-surface">
                      {selectedTeam.name}
                    </h2>
                    <span className="bg-surface-raised text-on-surface font-mono text-[10px] px-1.5 py-0.5 rounded border border-outline flex items-center gap-1">
                      {selectedTeam.titleId ? (
                        <>
                          <Lock className="w-3 h-3 text-on-surface-muted" />
                          <span className="text-on-surface-muted font-bold">
                            {selectedTeam.paddle} · FRANCHISE PERMANENT (LOCKED)
                          </span>
                        </>
                      ) : (
                        <span>{selectedTeam.paddle} · NO TITLE YET</span>
                      )}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-on-surface flex items-center gap-2 flex-wrap">
                    <span>
                      Slots: {selectedTeam.n}/{vm.cfg.max}
                      {selectedTeam.titleId
                        ? ` · ${selectedTeam.short} (${formatCurrency(selectedTeam.titlePrice)})`
                        : ''}
                      {' '}· OS: {selectedTeam.os}/{vm.cfg.os}
                    </span>
                    <span
                      className={`px-1.5 py-0.2 rounded border text-[10px] font-bold ${
                        selectedTeam.bowlersNeeded === 0
                          ? 'bg-surface-raised/20 border-outline/50 text-on-surface-muted'
                          : 'bg-surface border-outline/50 text-on-surface-muted'
                      }`}
                    >
                      BOWL {selectedTeam.bowlers}/{vm.cfg.minBowlers}
                    </span>
                    <span
                      className={`px-1.5 py-0.2 rounded border text-[10px] font-bold ${
                        selectedTeam.wicketkeepersNeeded === 0
                          ? 'bg-surface-raised/20 border-outline/50 text-on-surface-muted'
                          : 'bg-surface border-outline/50 text-on-surface-muted'
                      }`}
                    >
                      WK {selectedTeam.wicketkeepers}/{vm.cfg.minWicketkeepers}
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-surface px-3 py-1.5 rounded border border-outline">
                <div className="text-right">
                  <div className="font-mono text-[10px] text-on-surface-muted">SQUAD SLOTS</div>
                  <div className="font-mono text-xs font-bold text-on-surface">
                    {selectedTeam.n}/{vm.cfg.max}
                  </div>
                </div>
                <div className="h-6 w-px bg-surface-raised" />
                <div className="text-right">
                  <div className="font-mono text-[10px] text-on-surface-muted">OVERSEAS</div>
                  <div className="font-mono text-xs font-bold text-on-surface-muted">
                    {selectedTeam.os}/{vm.cfg.os}
                  </div>
                </div>
                <div className="h-6 w-px bg-surface-raised" />
                <div className="text-right">
                  <div className="font-mono text-[10px] text-on-surface-muted">FRANCHISE</div>
                  <div className="font-mono text-xs font-bold text-on-surface-muted">
                    {selectedTeam.titleSubFranchise
                      ? `${selectedTeam.short} · LSG`
                      : selectedTeam.titleId
                        ? selectedTeam.short
                        : 'PENDING'}
                  </div>
                </div>
              </div>
            </div>

            {/* Filter & Role Controls */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-on-surface-muted absolute left-2.5 top-2 pointer-events-none" />
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter roster by player, role, or country..."
                  aria-label="Filter squad roster"
                  className="w-full bg-surface border border-outline rounded pl-8 pr-3 py-1 text-xs text-on-surface placeholder:text-on-surface-muted font-mono focus:outline-none focus:border-outline"
                />
              </div>
              <div className="flex items-center gap-1 bg-surface p-0.5 rounded border border-outline">
                {['ALL', 'Batter', 'Bowler', 'All-Rounder', 'Wicketkeeper'].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setRoleFilter(role)}
                    className={`px-2 py-0.5 rounded font-mono text-[10px] transition-colors whitespace-nowrap ${
                      roleFilter === role
                        ? 'bg-primary text-on-primary font-bold'
                        : 'text-on-surface hover:text-on-surface'
                    }`}
                  >
                    {role === 'ALL' ? 'All Roles' : role}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between px-2.5 py-1 bg-surface/70 border border-outline rounded text-[11px] font-mono text-on-surface">
              <span className="flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-on-surface-muted shrink-0" />
                <span>
                  Auctioned franchise titles are permanent once sold. Releasing a player returns the lot to the pending auction pool.
                </span>
              </span>
              {selectedTeam.titleId && (
                <span
                  data-testid="title-locked-badge"
                  className="ml-2 px-2 py-0.5 rounded border border-outline/50 bg-primary/15 text-on-surface-muted text-[10px] font-bold flex items-center gap-1 shrink-0"
                >
                  <Lock className="w-3 h-3" />
                  <span>{selectedTeam.short} LOCKED</span>
                </span>
              )}
              {vm.lot && (
                <span className="text-on-surface-muted font-semibold shrink-0 ml-2">
                  Finish active lot before releasing
                </span>
              )}
            </div>
          </div>

          {/* Squad Table */}
          <div className="flex-1 overflow-y-auto custom-scroll">
            {filteredSquad.length === 0 ? (
              <div className="p-8 text-center">
                <p className="font-display text-base text-on-surface font-semibold">
                  {selectedTeam.squad.length === 0
                    ? `No auction signings yet for ${selectedTeam.name}`
                    : 'No players match the current filter'}
                </p>
                <p className="font-mono text-xs text-on-surface-muted mt-1">
                  {selectedTeam.squad.length === 0
                    ? selectedTeam.held > 0
                      ? `${selectedTeam.held} pre-retained slots active in MINI preset.`
                      : 'Sign players on the Stage tab to populate this roster.'
                    : 'Clear the search box or switch the role filter.'}
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-surface border-b border-outline z-10">
                  <tr className="font-mono text-[10px] text-on-surface-muted tracking-wider">
                    <th className="py-2 px-3">LOT</th>
                    <th className="py-2 px-3">PLAYER</th>
                    <th className="py-2 px-3">ROLE</th>
                    <th className="py-2 px-3">ORIGIN</th>
                    <th className="py-2 px-3 text-right">PRICE</th>
                    <th className="py-2 px-3 text-center">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline/60 font-mono text-xs">
                  {filteredSquad.map((player) => (
                    <tr
                      key={player.id}
                      className="hover:bg-surface transition-colors"
                    >
                      <td className="py-2 px-3 text-on-surface-muted text-[11px]">{player.id}</td>
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          {selectedTeam.short === 'DC' ? (
                            <PlayerTeamLogoPill teamShort={selectedTeam.short} teamName={selectedTeam.name} size="sm" />
                          ) : (
                            <div className="w-6 h-6 rounded bg-surface border border-outline flex items-center justify-center font-bold text-on-surface text-[10px] shrink-0">
                              {getInitials(player.name)}
                            </div>
                          )}
                          <div>
                            <span className="font-sans font-semibold text-on-surface block">
                              {player.name}
                            </span>
                            <span className="text-[10px] text-on-surface-muted block">
                              {formatPlayerCardMeta(player)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-on-surface">{formatRole(player.role)}</td>
                      <td className="py-2 px-3">
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] ${
                            player.os
                              ? 'bg-live/10 border-live/40 text-live'
                              : 'bg-surface border-outline text-on-surface-muted'
                          }`}
                        >
                          {player.os ? `OVERSEAS (${player.cc})` : `INDIAN (${player.cc})`}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-on-surface-muted">
                        {formatCurrency(player.price)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          disabled={Boolean(vm.lot) || busy}
                          onClick={() =>
                            setPendingRelease({
                              team: selectedTeam,
                              pid: player.id,
                              name: player.name,
                              price: player.price,
                            })
                          }
                          className="px-2 py-0.5 border border-outline rounded text-on-surface text-[10px] hover:border-outline hover:text-on-surface-muted hover:bg-surface-raised/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          RELEASE
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* PANEL B: SQUAD & COMPOSITION RADAR (5 Cols) */}
        <section className="col-span-12 lg:col-span-5 flex flex-col h-full overflow-hidden bg-surface min-h-0">
          <div className="px-4 py-2.5 bg-surface border-b border-outline shrink-0 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-on-surface">
                  Squad &amp; Composition Radar
                </h2>
                <span className="bg-surface-raised/20 text-on-surface-muted border border-outline/30 px-1.5 py-0.5 rounded font-mono text-[10px]">
                  LIVE ROSTERS
                </span>
              </div>
              <p className="font-mono text-[11px] text-on-surface-muted">
                Click any franchise row to inspect its squad
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-surface border-b border-outline z-10 font-mono text-[10px] text-on-surface-muted">
                <tr>
                  <th className="py-2 px-2.5"># FRANCHISE</th>
                  <th className="py-2 px-2.5 text-center">TITLE</th>
                  <th className="py-2 px-2.5 text-center">SLOTS</th>
                  <th className="py-2 px-2.5 text-center">BOWL / WK</th>
                  <th className="py-2 px-2.5 text-center">O/S</th>
                  <th className="py-2 px-2.5 text-center">QUOTA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/60 font-mono text-xs">
                {rankedTeams.map((t, index) => {
                  const isSelected = t.id === selectedTeam.id;
                  const pct = Math.min(100, Math.round((t.n / Math.max(1, vm.cfg.max)) * 100));
                  return (
                    <tr
                      key={t.id}
                      onClick={() => setSelectedTeamId(t.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-primary/15'
                          : 'hover:bg-surface'
                      }`}
                    >
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          <span className="text-on-surface-muted w-4">{index + 1}</span>
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                          />
                          <div className="min-w-0">
                            <span
                              className={`font-bold block truncate ${
                                isSelected ? 'text-on-surface-muted' : 'text-on-surface'
                              }`}
                            >
                              {t.short}
                            </span>
                            {t.titleSubFranchise && (
                              <span className="text-[9px] text-on-surface-muted block truncate">
                                Sub: LSG
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-center">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                            t.titleId
                              ? 'bg-primary/15 border-outline/50 text-on-surface-muted'
                              : 'bg-surface border-outline text-on-surface-muted'
                          }`}
                        >
                          {t.titleId ? t.short : 'NONE'}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-center text-on-surface">
                        <div>{t.n}/{vm.cfg.max}</div>
                        <div className="w-14 h-1 bg-surface-raised rounded mx-auto mt-1 overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: 'var(--color-primary)',
                            }}
                          />
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-center text-[10px]">
                        <span className={t.bowlersNeeded === 0 ? 'text-on-surface-muted font-bold' : 'text-on-surface-muted'}>
                          {t.bowlers}/{vm.cfg.minBowlers}B
                        </span>
                        <span className="text-on-surface-muted mx-0.5">·</span>
                        <span className={t.wicketkeepersNeeded === 0 ? 'text-on-surface-muted font-bold' : 'text-on-surface-muted'}>
                          {t.wicketkeepers}/{vm.cfg.minWicketkeepers}W
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-center text-on-surface">
                        {t.os}/{vm.cfg.os}
                      </td>
                      <td className="py-2 px-2.5 text-center">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border whitespace-nowrap ${
                            t.compositionOk
                              ? 'bg-surface-raised/20 border-outline text-on-surface-muted'
                              : 'bg-surface-raised/15 border-outline/60 text-on-surface-muted'
                          }`}
                        >
                          {t.compositionOk ? 'QUOTA OK' : `NEED ${t.bowlersNeeded}B/${t.wicketkeepersNeeded}W`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mini Tactical Analytics */}
          <div className="p-3 bg-surface border-t border-outline shrink-0 grid grid-cols-2 gap-2">
            <div className="p-2.5 bg-surface rounded border border-outline">
              <div className="font-mono text-[10px] text-on-surface-muted">
                AVG SQUAD UTILIZATION
              </div>
              <div className="font-display text-lg font-bold text-on-surface">
                {avgSquadUtil}%
              </div>
              <div className="w-full h-1 bg-surface-raised rounded mt-1 overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${avgSquadUtil}%` }} />
              </div>
            </div>
            <div
              className="p-2.5 bg-surface rounded border border-outline"
              data-testid="overseas-80-by-80"
            >
              <div className="font-mono text-[10px] text-on-surface-muted">
                OVERSEAS SLOTS REMAINING ({vm.teams.length} × {vm.cfg.os})
              </div>
              <div className="font-display text-lg font-bold text-on-surface-muted">
                {overseasRemaining} / {vm.teams.length * vm.cfg.os}
              </div>
              <div className="w-full h-1 bg-surface-raised rounded mt-1 overflow-hidden">
                <div
                  className="h-full bg-surface-raised"
                  style={{
                    width: `${Math.round(
                      (overseasRemaining / (vm.teams.length * vm.cfg.os)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* BOTTOM TELEMETRY STRIP */}
      <footer className="h-10 bg-surface border-t border-outline px-4 flex items-center justify-between shrink-0 font-mono text-[11px] text-on-surface">
        <div className="flex items-center gap-3 overflow-x-auto">
          <span>
            TITLES SOLD:{' '}
            <strong className="text-on-surface-muted">
              {vm.counts.titlesSold} / {vm.counts.titlesTotal}
            </strong>
          </span>
          <span className="text-on-surface-muted">/</span>
          <span>
            OVERSEAS LEFT:{' '}
            <strong className="text-on-surface-muted">
              {overseasRemaining} / {vm.teams.length * vm.cfg.os}
            </strong>
          </span>
          <span className="text-on-surface-muted">/</span>
          <span>
            PLAYERS SOLD: <strong className="text-on-surface">{vm.counts.sold}</strong>
          </span>
        </div>
        <div className="hidden md:flex items-center gap-2 text-[10px] text-on-surface-muted">
          <span>Click any row on the right to switch franchise roster</span>
        </div>
      </footer>

      {/* RELEASE CONFIRMATION MODAL */}
      {pendingRelease && (
        <div
          className="fixed inset-0 bg-surface/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="release-dialog-title"
        >
          <div className="bg-surface border-2 border-outline/60 rounded-lg max-w-md w-full p-5 ">
            <h3
              id="release-dialog-title"
              className="font-display text-lg font-bold text-on-surface"
            >
              Confirm Player Release
            </h3>
            <p className="text-sm text-on-surface mt-2">
              Release <strong className="text-on-surface">{pendingRelease.name}</strong> from{' '}
              <strong className="text-on-surface-muted">{pendingRelease.team.name}</strong>?
            </p>
            <p className="font-mono text-xs text-on-surface-muted mt-2 bg-surface p-2.5 rounded border border-outline">
              Lot returns to the pending auction pool (last recorded bid: {formatCurrency(pendingRelease.price)}).
            </p>
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setPendingRelease(null)}
                className="px-3.5 py-1.5 rounded border border-outline text-on-surface hover:text-on-surface font-mono text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmRelease}
                className="px-4 py-1.5 rounded bg-error hover:bg-error/90 text-on-primary border border-error font-mono text-xs font-bold"
              >
                Confirm Release
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
