import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download } from 'lucide-react';
import type { AuctionViewModel, TeamView } from '../auction/types.ts';
import { formatCurrency } from '../auction/engine.ts';
import { TeamLogoBadge } from './TeamLogoBadge.tsx';

type SortKey = 'name' | 'n' | 'os' | 'bowlers' | 'wicketkeepers';

interface OperatorTeamStatsProps {
  vm: AuctionViewModel;
}

export function OperatorTeamStats({ vm }: OperatorTeamStatsProps) {
  const [sortKey, setSortKey] = useState<SortKey>('n');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const sortedTeams = useMemo(() => {
    const copy = [...vm.teams];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else {
        cmp = a[sortKey] - b[sortKey];
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [vm.teams, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 inline ml-1 text-on-surface-muted" />
    ) : (
      <ArrowDown className="w-3 h-3 inline ml-1 text-on-surface-muted" />
    );
  };

  const totalPlayers = vm.teams.reduce((a, t) => a + t.n, 0);
  const totalOverseas = vm.teams.reduce((a, t) => a + t.os, 0);
  const totalBowlers = vm.teams.reduce((a, t) => a + t.bowlers, 0);
  const totalWicketkeepers = vm.teams.reduce((a, t) => a + t.wicketkeepers, 0);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-surface p-4 gap-3">
      <div className="flex items-center justify-between flex-wrap gap-3 bg-surface border border-outline rounded p-3 shrink-0">
        <div>
          <h1 className="font-display text-xl font-bold text-on-surface">
            Franchise Roster &amp; Composition Ledger
          </h1>
          <p className="font-mono text-xs text-on-surface mt-0.5">
            Sortable order-wise squad compliance across all {vm.teams.length} club teams ({vm.preset} · manual funds mode)
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="px-3 py-1.5 rounded bg-surface border border-outline font-mono text-xs">
            <span className="text-on-surface-muted">TITLES SOLD: </span>
            <strong className="text-on-surface-muted">
              {vm.counts.titlesSold}/{vm.counts.titlesTotal}
            </strong>
          </div>
          <div className="px-3 py-1.5 rounded bg-surface border border-outline font-mono text-xs">
            <span className="text-on-surface-muted">OS USED: </span>
            <strong className="text-on-surface-muted">
              {totalOverseas}/{vm.teams.length * vm.cfg.os}
            </strong>
          </div>
          <a
            href="/api/export.csv"
            download="auction-results.csv"
            className="px-3.5 py-2 rounded bg-surface-raised hover:bg-surface-raised/90 text-on-surface-muted border border-outline font-mono text-xs font-extrabold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      <div className="flex-1 bg-surface border border-outline rounded overflow-auto custom-scroll">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-surface border-b border-outline font-mono text-[11px] text-on-surface z-10">
            <tr>
              <th className="py-2.5 px-4">
                <button type="button" onClick={() => toggleSort('name')} className="hover:text-on-surface-muted">
                  FRANCHISE / TEAM {renderSortIcon('name')}
                </button>
              </th>
              <th className="py-2.5 px-4">FRANCHISE TITLE &amp; SUB</th>
              <th className="py-2.5 px-3 text-center">
                <button type="button" onClick={() => toggleSort('n')} className="hover:text-on-surface-muted">
                  PLAYERS {renderSortIcon('n')}
                </button>
              </th>
              <th className="py-2.5 px-3 text-center">
                <button type="button" onClick={() => toggleSort('bowlers')} className="hover:text-on-surface-muted">
                  BOWLERS {renderSortIcon('bowlers')}
                </button>
              </th>
              <th className="py-2.5 px-3 text-center">
                <button type="button" onClick={() => toggleSort('wicketkeepers')} className="hover:text-on-surface-muted">
                  WICKETKEEPERS {renderSortIcon('wicketkeepers')}
                </button>
              </th>
              <th className="py-2.5 px-3 text-center">
                <button type="button" onClick={() => toggleSort('os')} className="hover:text-on-surface-muted">
                  OVERSEAS {renderSortIcon('os')}
                </button>
              </th>
              <th className="py-2.5 px-4 text-center">COMPOSITION STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline/60 font-mono text-xs">
            {sortedTeams.map((t: TeamView) => (
              <tr key={t.id} className="hover:bg-surface transition-colors">
                <td className="py-2.5 px-4">
                  <div className="flex items-center gap-2.5">
                    <TeamLogoBadge team={t} size="sm" />
                    <div>
                      <span className="font-sans font-semibold text-on-surface block">{t.name}</span>
                      <span className="text-[10px] text-on-surface-muted">
                        {t.paddle} · {t.slotLabel}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-4">
                  {t.titleId ? (
                    <div>
                      <span className="font-bold text-on-surface-muted">
                        {t.short} · {t.titleName}
                      </span>
                      <span className="block text-[10px] text-on-surface-muted">
                        {t.titleSubFranchise
                          ? `Sub-Franchise: ${t.titleSubFranchise}`
                          : `Hammered @ ${formatCurrency(t.titlePrice)}`}
                      </span>
                    </div>
                  ) : (
                    <span className="text-on-surface-muted">No Title Claimed Yet</span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-center text-on-surface">
                  {t.n} / {vm.cfg.max}
                  <span className="text-[10px] text-on-surface-muted ml-1">
                    ({t.n >= vm.cfg.min ? 'Min OK' : `Need ${vm.cfg.min - t.n}`})
                  </span>
                </td>
                <td className="py-2.5 px-3 text-center">
                  <span className={t.bowlersNeeded === 0 ? 'text-on-surface-muted font-bold' : 'text-on-surface-muted'}>
                    {t.bowlers} / {vm.cfg.minBowlers}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-center">
                  <span className={t.wicketkeepersNeeded === 0 ? 'text-on-surface-muted font-bold' : 'text-on-surface-muted'}>
                    {t.wicketkeepers} / {vm.cfg.minWicketkeepers}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-center text-on-surface-muted">
                  {t.os} / {vm.cfg.os}
                </td>
                <td className="py-2.5 px-4 text-center">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border whitespace-nowrap ${
                      t.compositionOk
                        ? 'bg-live/10 border-live/40 text-live'
                        : 'bg-surface-raised/15 border-outline/60 text-on-surface-muted'
                    }`}
                  >
                    {t.compositionOk
                      ? 'QUOTA COMPLETE'
                      : `NEED ${t.bowlersNeeded}B · ${t.wicketkeepersNeeded}WK`}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-surface border-t-2 border-outline font-mono text-xs font-bold">
            <tr>
              <td className="py-2.5 px-4 text-on-surface-muted">ALL {vm.teams.length} FRANCHISES TOTAL</td>
              <td className="py-2.5 px-4 text-on-surface-muted">
                {vm.counts.titlesSold} / {vm.counts.titlesTotal} Titles
              </td>
              <td className="py-2.5 px-3 text-center text-on-surface">{totalPlayers}</td>
              <td className="py-2.5 px-3 text-center text-on-surface">{totalBowlers}</td>
              <td className="py-2.5 px-3 text-center text-on-surface">{totalWicketkeepers}</td>
              <td className="py-2.5 px-3 text-center text-on-surface-muted">
                {totalOverseas} / {vm.teams.length * vm.cfg.os}
              </td>
              <td className="py-2.5 px-4 text-center text-on-surface-muted font-normal">
                Sold: {vm.counts.sold} · Unsold: {vm.counts.unsold} · Pending: {vm.counts.left}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

