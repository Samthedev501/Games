import { WhotSuit } from '../types/whot';
import { SUIT_LABELS, WHOT_SUITS } from '../utils/whotEngine';
import { WhotShapeIcon } from './WhotShapeIcon';

interface ShapePickerModalProps {
  open: boolean;
  onSelectShape: (suit: WhotSuit) => void;
}

export function ShapePickerModal({ open, onSelectShape }: ShapePickerModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shape-picker-title"
    >
      <div className="w-full max-w-md rounded-lg bg-[#13161C] border border-[#252A34] p-6 shadow-2xl animate-card-enter">
        <div className="border-b border-[#252A34] pb-3 mb-4">
          <p className="font-mono text-xs text-[#D97706] tracking-wider">
            20 WHOT WILDCARD PLAYED
          </p>
          <h2 id="shape-picker-title" className="text-lg font-bold text-[#F3F4F6] mt-1">
            I need...
          </h2>
          <p className="text-xs text-[#8B949E] mt-1">
            Select the shape The House must match on the next play.
          </p>
        </div>

        <div className="grid grid-cols-5 gap-2.5">
          {WHOT_SUITS.map((suit) => (
            <button
              key={suit}
              type="button"
              onClick={() => onSelectShape(suit)}
              className="flex flex-col items-center justify-center gap-2 py-3.5 px-2 rounded-md bg-[#F8FAFC] border border-[#CBD5E1] text-[#0F172A] hover:border-[#F59E0B] hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              <WhotShapeIcon shape={suit} color="#0F172A" className="w-7 h-7" />
              <span className="font-mono text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {SUIT_LABELS[suit]}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
