import { Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AppealOption } from '../types/whot';
import { soundEngine } from '../utils/audio';

export const APPEAL_OPTIONS: AppealOption[] = [
  {
    id: 'fake_pick_14',
    label: 'The House played a fake Pick 14',
    dismissalReason:
      'CCTV confirms the card was printed in red ink, which legally satisfies Section 14(b) of the Compound Penalty Act.',
  },
  {
    id: 'last_card',
    label: 'I clearly pressed Last Card',
    dismissalReason:
      'Auditors detected a 40ms gap between your button press and notarized Ministry timestamping. Declaration voided.',
  },
  {
    id: 'illegal_shape',
    label: 'House changed shape without a 20',
    dismissalReason:
      'Executive Shape Waivers do not require a 20 WHOT card when market liquidity is under House review.',
  },
  {
    id: 'phantom_check_up',
    label: 'House checked up with cards still in hand',
    dismissalReason:
      'Remaining cards were classified as non-voting ceremonial assets under Quorum Rounding Statute 4.2.',
  },
];

interface AppealModalProps {
  open: boolean;
  onClose: () => void;
  onPenaltyApplied: (selectedLabels: string[]) => void;
}

type ModalStage = 'FORM' | 'REVIEWING' | 'DENIED';

export function AppealModal({
  open,
  onClose,
  onPenaltyApplied,
}: AppealModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [stage, setStage] = useState<ModalStage>('FORM');
  const [dismissalText, setDismissalText] = useState<string>('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setSelectedIds([]);
      setStage('FORM');
      setDismissalText('');
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!open) return null;

  const toggleOption = (id: string) => {
    if (stage !== 'FORM') return;
    soundEngine.playButtonClick();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0 || stage !== 'FORM') return;

    soundEngine.playButtonClick();
    setStage('REVIEWING');

    const chosen = APPEAL_OPTIONS.filter((opt) => selectedIds.includes(opt.id));
    const reason =
      chosen[0]?.dismissalReason ??
      'Complaint dismissed due to insufficient regulatory standing.';

    timerRef.current = window.setTimeout(() => {
      setDismissalText(reason);
      setStage('DENIED');
      soundEngine.playAppealBuzzer();
      onPenaltyApplied(chosen.map((c) => c.label));
      timerRef.current = null;
    }, 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appeal-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg bg-[#13161C] border border-[#252A34] shadow-2xl overflow-hidden animate-card-enter">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#252A34] bg-[#0B0D10]/60">
          <div>
            <p className="font-mono text-[11px] text-[#F59E0B] tracking-wider">
              HOUSE MINISTRY OF CARD AFFAIRS · FORM WH-409
            </p>
            <h2
              id="appeal-modal-title"
              className="text-base font-bold text-[#F3F4F6] mt-0.5"
            >
              Formal Compliance Appeal
            </h2>
          </div>
          {stage !== 'REVIEWING' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close appeal modal"
              className="p-1.5 rounded text-[#8B949E] hover:text-[#F3F4F6] hover:bg-[#252A34]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6">
          {stage === 'FORM' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-[#8B949E] leading-relaxed">
                Select the alleged procedural irregularity for expedited review by the House Compliance Desk.
              </p>

              <div className="space-y-2.5">
                {APPEAL_OPTIONS.map((option) => {
                  const checked = selectedIds.includes(option.id);
                  return (
                    <label
                      key={option.id}
                      className={`flex items-start gap-3 p-3 rounded-md border transition-colors cursor-pointer ${
                        checked
                          ? 'bg-[#F59E0B]/10 border-[#F59E0B]/60 text-[#F3F4F6]'
                          : 'bg-[#0B0D10] border-[#252A34] text-[#F3F4F6] hover:border-[#3B4252]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOption(option.id)}
                        className="mt-0.5 h-4 w-4 accent-[#F59E0B] rounded cursor-pointer"
                      />
                      <span className="text-sm font-medium leading-snug">
                        {option.label}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#252A34]">
                <span className="font-mono text-[11px] text-[#8B949E]">
                  * Filing fee: 0 NGN (surcharges may apply)
                </span>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold text-[#8B949E] hover:text-[#F3F4F6] rounded border border-[#252A34] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Withdraw
                  </button>
                  <button
                    type="submit"
                    disabled={selectedIds.length === 0}
                    className="px-4 py-2 text-xs font-semibold rounded bg-[#F59E0B] text-[#0B0D10] hover:bg-[#FBBF24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Submit Appeal
                  </button>
                </div>
              </div>
            </form>
          )}

          {stage === 'REVIEWING' && (
            <div className="py-10 flex flex-col items-center justify-center text-center space-y-4">
              <Loader2 className="w-8 h-8 text-[#F59E0B] animate-spin" />
              <div>
                <p className="font-mono text-sm font-semibold text-[#F3F4F6]">
                  Reviewing CCTV & card stock...
                </p>
                <p className="font-mono text-xs text-[#8B949E] mt-1">
                  Cross-checking notarized table telemetry
                </p>
              </div>
            </div>
          )}

          {stage === 'DENIED' && (
            <div className="space-y-5">
              <div className="flex flex-col items-center justify-center py-4 px-4 rounded-md bg-[#0B0D10] border border-[#DC2626]/40">
                <div className="animate-stamp-slam border-4 border-[#DC2626] px-5 py-2 rounded-sm">
                  <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-[0.16em] text-[#DC2626]">
                    APPEAL DENIED
                  </span>
                </div>
                <p className="font-mono text-xs text-[#DC2626] mt-4 font-semibold">
                  PENALTY ASSESSED: +2 CARDS DEALT TO YOUR HAND
                </p>
              </div>

              <div className="p-3.5 rounded-md bg-[#0B0D10] border border-[#252A34]">
                <p className="font-mono text-[11px] text-[#8B949E] mb-1">
                  OFFICIAL DISMISSAL REASON
                </p>
                <p className="text-sm text-[#F3F4F6] leading-relaxed">
                  {dismissalText}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 text-xs font-semibold rounded bg-[#252A34] text-[#F3F4F6] hover:bg-[#323946] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Acknowledge Ruling
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
