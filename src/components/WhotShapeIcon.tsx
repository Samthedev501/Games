import { WhotShape } from '../types/whot';

interface WhotShapeIconProps {
  shape: WhotShape;
  className?: string;
  color?: string;
}

export function WhotShapeIcon({
  shape,
  className = 'w-8 h-8',
  color = 'currentColor',
}: WhotShapeIconProps) {
  switch (shape) {
    case 'circle':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill={color} />
        </svg>
      );

    case 'triangle':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 7L58 53H6L32 7Z" fill={color} strokeLinejoin="round" />
        </svg>
      );

    case 'cross':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M23 8H41V23H56V41H41V56H23V41H8V23H23V8Z"
            fill={color}
          />
        </svg>
      );

    case 'square':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="2" fill={color} />
        </svg>
      );

    case 'star':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 6L39.6 22.8L58 25.1L44.4 37.8L48 56L32 47L16 56L19.6 37.8L6 25.1L24.4 22.8L32 6Z"
            fill={color}
          />
        </svg>
      );

    case 'whot':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Sovereign Crown + Emblem for 20 WHOT */}
          <path
            d="M10 44L14 20L24 31L32 14L40 31L50 20L54 44H10Z"
            fill={color}
          />
          <rect x="10" y="47" width="44" height="6" rx="1.5" fill={color} />
          <circle cx="32" cy="11" r="3" fill={color} />
          <circle cx="13" cy="17" r="2.5" fill={color} />
          <circle cx="51" cy="17" r="2.5" fill={color} />
        </svg>
      );
  }
}
