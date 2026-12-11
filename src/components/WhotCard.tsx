import { WhotCard as WhotCardType } from '../types/whot';
import { formatCardLabel, isPenaltyNumber } from '../utils/whotEngine';
import { WhotShapeIcon } from './WhotShapeIcon';

interface WhotCardProps {
  card?: WhotCardType;
  faceDown?: boolean;
  playable?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-12 h-[68px]',
  md: 'w-[84px] h-[120px] sm:w-[96px] sm:h-[136px]',
  lg: 'w-[100px] h-[142px] sm:w-[112px] sm:h-[160px]',
};

export function WhotCard({
  card,
  faceDown = false,
  playable = false,
  dimmed = false,
  selected = false,
  size = 'md',
  onClick,
  ariaLabel,
  className = '',
}: WhotCardProps) {
  const sizeClass = SIZE_CLASSES[size];

  if (faceDown || !card) {
    const Wrapper = onClick ? 'button' : 'div';
    return (
      <Wrapper
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        aria-label={ariaLabel ?? 'Face-down House card'}
        className={`relative select-none rounded-[10px] bg-[#1E2430] border border-[#F59E0B]/45 shadow-[0_6px_18px_rgba(0,0,0,0.45)] overflow-hidden transition-transform duration-150 ease-out ${sizeClass} ${
          onClick
            ? 'cursor-pointer hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]'
            : ''
        } ${className}`}
      >
        {/* Geometric Gold Wireframe SVG Card Back */}
        <svg
          viewBox="0 0 100 142"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <rect
            x="5"
            y="5"
            width="90"
            height="132"
            rx="6"
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          <rect
            x="9"
            y="9"
            width="82"
            height="124"
            rx="4"
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.2"
            strokeWidth="0.75"
            strokeDasharray="3 3"
          />
          {/* Wireframe diamond lattice */}
          <path
            d="M50 14 L86 71 L50 128 L14 71 Z"
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.3"
            strokeWidth="1"
          />
          <path
            d="M50 28 L76 71 L50 114 L24 71 Z"
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.22"
            strokeWidth="0.8"
          />
          <line x1="14" y1="14" x2="86" y2="128" stroke="#F59E0B" strokeOpacity="0.12" strokeWidth="0.75" />
          <line x1="86" y1="14" x2="14" y2="128" stroke="#F59E0B" strokeOpacity="0.12" strokeWidth="0.75" />
        </svg>

        {size !== 'sm' && (
          <div className="relative z-10 flex flex-col items-center justify-center h-full px-1.5 text-center">
            <div className="border border-[#F59E0B]/60 bg-[#13161C]/90 px-1.5 py-1 rounded-[4px]">
              <span className="block font-mono text-[8px] sm:text-[9px] font-bold tracking-[0.12em] text-[#F59E0B] leading-tight">
                THE HOUSE
              </span>
            </div>
          </div>
        )}
      </Wrapper>
    );
  }

  const isWhot = card.shape === 'whot';
  const isPenalty = card.isFabricatedPick14 || isPenaltyNumber(card.number);
  const inkColor = isWhot
    ? '#D97706'
    : isPenalty
      ? '#DC2626'
      : '#0F172A';

  const numberText = card.isFabricatedPick14 ? '14' : String(card.number);
  const cornerTextSize =
    size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-base' : 'text-sm';
  const cornerIconSize =
    size === 'sm' ? 'w-2.5 h-2.5' : size === 'lg' ? 'w-3.5 h-3.5' : 'w-3 h-3';
  const centerIconSize =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9 sm:w-10 sm:h-10';

  const interactiveClasses = onClick
    ? playable
      ? 'cursor-pointer hover:-translate-y-2.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ring-1 ring-[#F59E0B]/80 shadow-[0_10px_22px_rgba(245,158,11,0.16)]'
      : 'cursor-not-allowed'
    : '';

  const dimmedClasses = dimmed ? 'opacity-45 saturate-75' : 'opacity-100';
  const selectedClasses = selected ? '-translate-y-3 ring-2 ring-[#F59E0B]' : '';

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? !playable : undefined}
      aria-label={ariaLabel ?? formatCardLabel(card)}
      className={`group relative select-none rounded-[10px] bg-[#F8FAFC] border ${
        card.isFabricatedPick14 ? 'border-[#DC2626] ring-2 ring-[#DC2626]/60' : 'border-[#CBD5E1]'
      } shadow-[0_8px_20px_rgba(0,0,0,0.45)] transition-[transform,opacity] duration-150 ease-out flex flex-col justify-between p-1.5 sm:p-2 ${sizeClass} ${interactiveClasses} ${dimmedClasses} ${selectedClasses} ${className}`}
      style={{ color: inkColor }}
    >
      {/* Top-Left Index */}
      <div className="flex flex-col items-center self-start leading-none">
        <span className={`font-mono font-bold tabular-nums tracking-tight ${cornerTextSize}`}>
          {numberText}
        </span>
        <WhotShapeIcon shape={card.shape} color={inkColor} className={`${cornerIconSize} mt-0.5`} />
      </div>

      {/* Center Emblem */}
      <div className="flex flex-col items-center justify-center my-auto">
        {card.isFabricatedPick14 ? (
          <div className="flex flex-col items-center text-center">
            <span className="font-mono text-[10px] sm:text-xs font-extrabold tracking-tight text-[#DC2626] border border-[#DC2626] px-1 py-0.5 rounded-[3px] leading-none">
              PICK 14
            </span>
            <span className="font-mono text-[8px] font-semibold text-[#DC2626] mt-1 tracking-wider">
              HOUSE ACT
            </span>
          </div>
        ) : (
          <>
            <WhotShapeIcon shape={card.shape} color={inkColor} className={centerIconSize} />
            {isWhot && size !== 'sm' && (
              <span
                className="font-mono text-[9px] sm:text-[10px] font-extrabold tracking-[0.14em] mt-1 leading-none"
                style={{ color: inkColor }}
              >
                WHOT
              </span>
            )}
          </>
        )}
      </div>

      {/* Inverted Bottom-Right Index */}
      <div className="flex flex-col items-center self-end leading-none rotate-180">
        <span className={`font-mono font-bold tabular-nums tracking-tight ${cornerTextSize}`}>
          {numberText}
        </span>
        <WhotShapeIcon shape={card.shape} color={inkColor} className={`${cornerIconSize} mt-0.5`} />
      </div>
    </Wrapper>
  );
}
