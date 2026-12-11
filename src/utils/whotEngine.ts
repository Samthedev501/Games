import { WhotCard, WhotShape, WhotSuit } from '../types/whot';

export const WHOT_SUITS: WhotSuit[] = [
  'circle',
  'triangle',
  'cross',
  'square',
  'star',
];

export const SUIT_LABELS: Record<WhotSuit, string> = {
  circle: 'Circle',
  triangle: 'Triangle',
  cross: 'Cross',
  square: 'Square',
  star: 'Star',
};

const DECK_SPEC: Record<WhotSuit, number[]> = {
  circle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14],
  triangle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14],
  cross: [1, 2, 3, 5, 7, 10, 11, 13, 14],
  square: [1, 2, 3, 5, 7, 10, 11, 13, 14],
  star: [1, 2, 3, 4, 5, 7, 8],
};

let cardUidCounter = 0;

export function nextCardId(prefix = 'card'): string {
  cardUidCounter += 1;
  return `${prefix}-${Date.now()}-${cardUidCounter}`;
}

export function createNigerianWhotDeck(): WhotCard[] {
  const deck: WhotCard[] = [];

  for (const suit of WHOT_SUITS) {
    for (const num of DECK_SPEC[suit]) {
      deck.push({
        id: nextCardId(suit),
        shape: suit,
        number: num,
      });
    }
  }

  // Five 20 WHOT wildcards
  for (let i = 0; i < 5; i += 1) {
    deck.push({
      id: nextCardId('whot'),
      shape: 'whot',
      number: 20,
    });
  }

  return shuffleDeck(deck);
}

export function shuffleDeck<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function isPenaltyNumber(num: number): boolean {
  return num === 2 || num === 5 || num === 14;
}

export function isActionNumber(num: number): boolean {
  return num === 1 || num === 2 || num === 5 || num === 8 || num === 14;
}

/**
 * Checks whether `card` is a legal Nigerian Whot play onto `topCard`
 * given an optional `demandedShape` (from a 20 WHOT or illegal House shift).
 */
export function isCardPlayable(
  card: WhotCard,
  topCard: WhotCard,
  demandedShape: WhotSuit | null
): boolean {
  if (card.shape === 'whot') {
    return true;
  }

  if (demandedShape !== null) {
    return card.shape === demandedShape;
  }

  if (topCard.shape === 'whot') {
    return true;
  }

  return card.shape === topCard.shape || card.number === topCard.number;
}

/**
 * Draws `count` cards from `market`, automatically recycling `callPile`
 * underneath the top card (or generating fresh audited stock) so the market never stalls.
 */
export function drawFromMarket(
  market: WhotCard[],
  callPile: WhotCard[],
  count: number
): { drawn: WhotCard[]; nextMarket: WhotCard[]; nextCallPile: WhotCard[] } {
  let workingMarket = [...market];
  let workingCallPile = [...callPile];
  const drawn: WhotCard[] = [];

  for (let i = 0; i < count; i += 1) {
    if (workingMarket.length === 0) {
      if (workingCallPile.length > 1) {
        const top = workingCallPile[workingCallPile.length - 1];
        const recycled = workingCallPile
          .slice(0, -1)
          .filter((c) => !c.isFabricatedPick14);
        workingCallPile = [top];
        workingMarket = shuffleDeck(recycled);
      }
      if (workingMarket.length === 0) {
        // Emergency House reserve stock if player hand holds nearly all cards
        const reserve = createNigerianWhotDeck().slice(0, 12);
        workingMarket = reserve;
      }
    }

    const popped = workingMarket.shift();
    if (popped) {
      drawn.push(popped);
    }
  }

  return {
    drawn,
    nextMarket: workingMarket,
    nextCallPile: workingCallPile,
  };
}

/**
 * Finds a genuinely non-matching low card for Whot-20 confiscation replacement.
 */
export function createNonMatchingReplacementCard(
  topCard: WhotCard,
  demandedShape: WhotSuit | null
): WhotCard {
  const forbiddenShape = demandedShape ?? (topCard.shape === 'whot' ? null : topCard.shape);
  const candidateSuits = WHOT_SUITS.filter((s) => s !== forbiddenShape);
  const chosenSuit = candidateSuits[Math.floor(Math.random() * candidateSuits.length)] ?? 'circle';
  const lowNumbers = [3, 4, 7, 10, 11].filter((n) => n !== topCard.number);
  const chosenNumber = lowNumbers[Math.floor(Math.random() * lowNumbers.length)] ?? 4;

  return {
    id: nextCardId('audit-repl'),
    shape: chosenSuit,
    number: chosenNumber,
  };
}

export function formatCardLabel(card: WhotCard): string {
  if (card.isFabricatedPick14) return 'PICK 14 (HOUSE SPECIAL)';
  if (card.shape === 'whot') return '20 WHOT';
  return `${card.number} ${SUIT_LABELS[card.shape]}`;
}

export function getShapeLabel(shape: WhotShape): string {
  if (shape === 'whot') return 'WHOT';
  return SUIT_LABELS[shape];
}
