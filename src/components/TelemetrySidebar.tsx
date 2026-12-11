import { Scale } from 'lucide-react';
import { ViolationEntry } from '../types/whot';

interface TelemetrySidebarProps {
  matchNumber: number;
  playerScore: number;
  houseScore: number;
  violations: ViolationEntry[];
  onOpenAppeal: () => void;
}

export function TelemetrySidebar({
  matchNumber,
  playerScore,
  houseScore,
  violations,
  onOpenAppeal,
}: TelemetrySidebarProps) {
  const paddedMatch = String(matchNumber).padStart(3, '0');
  const violationCount = violations.length;

  return (
    <aside className="flex flex-col gap-4 w-full">
      {/* Sidebar Card 1: OFFICIAL SCORE */}
      <section className="rounded-lg bg-[#13161C] border border-[#252A34] p-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#252A34]">
          <h2 className="font-mono text-xs font-bold tracking-[0.08em] text-[#F3F4F6]">
            OFFICIAL SCORE
          </h2>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#8B949E]">
            MATCH #{paddedMatch}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 my-4">
          <div className="rounded-md bg-[#0B0D10] border border-[#252A34] px-3.5 py-3">
            <span className="block font-mono text-[11px] text-[#8B949E]">YOU</span>
            <span className="block font-mono text-2xl font-bold tabular-nums text-[#F3F4F6] mt-0.5">
              {playerScore}
            </span>
          </div>
          <div className="rounded-md bg-[#0B0D10] border border-[#252A34] px-3.5 py-3">
            <span className="block font-mono text-[11px] text-[#F59E0B]">THE HOUSE</span>
            <span className="block font-mono text-2xl font-bold tabular-nums text-[#F3F4F6] mt-0.5">
              {houseScore}
            </span>
          </div>
        </div>

        <p className="font-mono text-[11px] text-[#8B949E] leading-relaxed">
          * Score certified by the House Ministry of Card Affairs.
        </p>
      </section>

      {/* Sidebar Card 2: INCIDENT REPORT */}
      <section className="rounded-lg bg-[#13161C] border border-[#252A34] p-5 flex flex-col flex-1 min-h-[280px] max-h-[440px]">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#252A34]">
          <h2 className="font-mono text-xs font-bold tracking-[0.08em] text-[#F3F4F6]">
            INCIDENT REPORT
          </h2>
          <span
            className={`font-mono text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded border ${
              violationCount > 0
                ? 'bg-[#F59E0B]/10 border-[#F59E0B]/50 text-[#F59E0B]'
                : 'bg-[#0B0D10] border-[#252A34] text-[#8B949E]'
            }`}
          >
            {violationCount} {violationCount === 1 ? 'violation' : 'violations'}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto terminal-scroll mt-3 pr-1 space-y-2.5">
          {violationCount === 0 ? (
            <div className="h-full min-h-[160px] flex items-center justify-center text-center px-4">
              <p className="font-mono text-xs text-[#8B949E]">
                Nothing suspicious yet. Play your card.
              </p>
            </div>
          ) : (
            violations.map((entry) => (
              <div
                key={entry.id}
                className="rounded-md bg-[#0B0D10] border border-[#252A34] px-3 py-2.5 animate-violation-flash"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[10px] font-semibold text-[#F59E0B] tabular-nums">
                    LOG #{String(entry.index).padStart(2, '0')}
                  </span>
                  <span className="font-mono text-[10px] text-[#8B949E] tabular-nums">
                    {entry.timestamp}
                  </span>
                </div>
                <p className="font-mono text-xs text-[#F3F4F6] leading-relaxed">
                  {entry.message}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Sidebar Action: FILE AN APPEAL */}
        <div className="pt-4 mt-3 border-t border-[#252A34]">
          <button
            type="button"
            onClick={onOpenAppeal}
            disabled={violationCount === 0}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#252A34] bg-[#0B0D10] text-xs font-mono font-semibold text-[#F3F4F6] hover:border-[#F59E0B] hover:text-[#F59E0B] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#252A34] disabled:hover:text-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            <span>FILE AN APPEAL</span>
          </button>
        </div>
      </section>
    </aside>
  );
}
