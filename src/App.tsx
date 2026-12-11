import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Layers,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppealModal } from './components/AppealModal';
import { ShapePickerModal } from './components/ShapePickerModal';
import { TelemetrySidebar } from './components/TelemetrySidebar';
import { WhotCard } from './components/WhotCard';
import { WhotShapeIcon } from './components/WhotShapeIcon';
import {
  CheatCode,
  GamePhase,
  TableNotice,
  ViolationEntry,
  WhotCard as WhotCardType,
  WhotSuit,
} from './types/whot';
import { soundEngine } from './utils/audio';
import {
  createNigerianWhotDeck,
  createNonMatchingReplacementCard,
  drawFromMarket,
  getShapeLabel,
  isActionNumber,
  isCardPlayable,
  nextCardId,
  SUIT_LABELS,
  WHOT_SUITS,
} from './utils/whotEngine';

interface GameSnapshot {
  playerHand: WhotCardType[];
  houseHand: WhotCardType[];
  callPile: WhotCardType[];
  market: WhotCardType[];
  demandedShape: WhotSuit | null;
  phase: GamePhase;
  playerTurnsTaken: number;
  lastCardArmed: boolean;
  lastCardProperlyCalled: boolean;
  violations: ViolationEntry[];
  notice: TableNotice | null;
  houseExtraTurns: number;
  usedCheats: CheatCode[];
}

function getTimestamp(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function createInitialGame(): GameSnapshot {
  const deck = createNigerianWhotDeck();
  const playerHand = deck.slice(0, 6);
  const houseHand = deck.slice(6, 12);
  const rest = deck.slice(12);

  // Pick a calm starting card (non-20, preferably non-action) for the Call Pile
  let startIdx = rest.findIndex((c) => c.shape !== 'whot' && !isActionNumber(c.number));
  if (startIdx === -1) {
    startIdx = rest.findIndex((c) => c.shape !== 'whot');
  }
  if (startIdx === -1) startIdx = 0;

  const startCard = rest[startIdx];
  const market = [...rest.slice(0, startIdx), ...rest.slice(startIdx + 1)];

  return {
    playerHand,
    houseHand,
    callPile: [startCard],
    market,
    demandedShape: null,
    phase: 'PLAYER_TURN',
    playerTurnsTaken: 0,
    lastCardArmed: false,
    lastCardProperlyCalled: false,
    violations: [],
    notice: {
      id: `init-${Date.now()}`,
      kind: 'info',
      title: 'TABLE OPEN · STANDARD NIGERIAN RULES',
      detail: `Match ${getShapeLabel(startCard.shape)} or ${startCard.number}, play a 20 WHOT, or draw from the Market.`,
    },
    houseExtraTurns: 0,
    usedCheats: [],
  };
}

export default function App() {
  const [matchNumber, setMatchNumber] = useState(1);
  const playerScore = 0;
  const [houseScore, setHouseScore] = useState(0);
  const [game, setGame] = useState<GameSnapshot>(() => createInitialGame());
  const [muted, setMuted] = useState(false);
  const [appealOpen, setAppealOpen] = useState(false);

  const gameRef = useRef(game);
  gameRef.current = game;

  const houseTimerRef = useRef<number | null>(null);

  const clearHouseTimer = useCallback(() => {
    if (houseTimerRef.current !== null) {
      window.clearTimeout(houseTimerRef.current);
      houseTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearHouseTimer();
  }, [clearHouseTimer]);

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    soundEngine.setMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.playButtonClick();
    }
  };

  const appendViolation = (
    currentViolations: ViolationEntry[],
    code: CheatCode,
    message: string
  ): ViolationEntry[] => {
    const nextIndex = currentViolations.length + 1;
    const entry: ViolationEntry = {
      id: `viol-${Date.now()}-${nextIndex}`,
      index: nextIndex,
      timestamp: getTimestamp(),
      code,
      message: `Violation #${String(nextIndex).padStart(2, '0')}: ${message}`,
    };
    return [entry, ...currentViolations];
  };

  const scheduleHouseTurn = useCallback(
    (delayMs = 820, pendingPenaltyAttack?: 2 | 5) => {
      clearHouseTimer();
      houseTimerRef.current = window.setTimeout(() => {
        houseTimerRef.current = null;
        runHouseTurn(pendingPenaltyAttack);
      }, delayMs);
    },
    [clearHouseTimer]
  );

  const runHouseTurn = (pendingPenaltyAttack?: 2 | 5) => {
    const cur = gameRef.current;
    if (cur.phase !== 'HOUSE_THINKING') return;

    const topCard = cur.callPile[cur.callPile.length - 1];
    const turns = cur.playerTurnsTaken;

    // CHEAT #1: Unannounced Pick 14 (countering Player's Pick Two or Pick Three after turn 3)
    if (pendingPenaltyAttack) {
      const suitForFake = topCard.shape === 'whot' ? 'circle' : topCard.shape;
      const fakePick14: WhotCardType = {
        id: nextCardId('pick14'),
        shape: suitForFake,
        number: 14,
        isFabricatedPick14: true,
      };
      const { drawn, nextMarket, nextCallPile } = drawFromMarket(
        cur.market,
        [...cur.callPile, fakePick14],
        14
      );
      const attackName = pendingPenaltyAttack === 2 ? 'Pick-Two' : 'Pick-Three';
      const nextViolations = appendViolation(
        cur.violations,
        'UNANNOUNCED_PICK_14',
        `Player ${attackName} converted to Pick-14 under Compound Penalty Act.`
      );
      soundEngine.playStampThud();
      setGame({
        ...cur,
        playerHand: [...cur.playerHand, ...drawn],
        callPile: nextCallPile,
        market: nextMarket,
        demandedShape: null,
        phase: 'PLAYER_TURN',
        lastCardArmed: false,
        violations: nextViolations,
        houseExtraTurns: 0,
        usedCheats: cur.usedCheats.includes('UNANNOUNCED_PICK_14')
          ? cur.usedCheats
          : [...cur.usedCheats, 'UNANNOUNCED_PICK_14'],
        notice: {
          id: `n-${Date.now()}`,
          kind: 'cheat',
          title: 'UNANNOUNCED PICK 14',
          detail: `The House countered your ${attackName} with a fabricated Pick 14. +14 cards dealt to your hand.`,
        },
      });
      return;
    }

    // CHEAT #5: Whot-20 Confiscation (when player is down to 1-2 cards with a 20 WHOT after turn 2)
    const whotIndex = cur.playerHand.findIndex((c) => c.shape === 'whot');
    if (turns >= 3 && cur.playerHand.length <= 2 && whotIndex !== -1) {
      const replacement = createNonMatchingReplacementCard(topCard, cur.demandedShape);
      const updatedPlayerHand = cur.playerHand.map((c, idx) =>
        idx === whotIndex ? replacement : c
      );
      const nextViolations = appendViolation(
        cur.violations,
        'WHOT_20_CONFISCATION',
        `Player's 20 WHOT confiscated for serial number auditing; non-matching ${getShapeLabel(
          replacement.shape
        )} ${replacement.number} issued.`
      );
      soundEngine.playStampThud();
      setGame({
        ...cur,
        playerHand: updatedPlayerHand,
        phase: 'PLAYER_TURN',
        violations: nextViolations,
        houseExtraTurns: 0,
        usedCheats: cur.usedCheats.includes('WHOT_20_CONFISCATION')
          ? cur.usedCheats
          : [...cur.usedCheats, 'WHOT_20_CONFISCATION'],
        notice: {
          id: `n-${Date.now()}`,
          kind: 'cheat',
          title: 'WHOT-20 CONFISCATED',
          detail: `The House seized your 20 WHOT for serial number auditing and issued a dead ${replacement.number} ${getShapeLabel(
            replacement.shape
          )}.`,
        },
      });
      return;
    }

    // CHEAT #6: Phantom Check-Up (House declares Check-Up while holding 2-4 cards)
    const eligibleForPhantom =
      turns >= 5 &&
      cur.violations.length >= 2 &&
      cur.houseHand.length >= 2 &&
      cur.houseHand.length <= 4;

    if (
      eligibleForPhantom &&
      (turns >= 8 || cur.violations.length >= 4 || Math.random() < 0.55)
    ) {
      const nextViolations = appendViolation(
        cur.violations,
        'PHANTOM_CHECK_UP',
        `House declared Check-Up with ${cur.houseHand.length} cards remaining due to quorum rounding.`
      );
      soundEngine.playStampThud();
      setHouseScore((s) => s + 1);
      setGame({
        ...cur,
        phase: 'HOUSE_WON',
        violations: nextViolations,
        houseExtraTurns: 0,
        usedCheats: cur.usedCheats.includes('PHANTOM_CHECK_UP')
          ? cur.usedCheats
          : [...cur.usedCheats, 'PHANTOM_CHECK_UP'],
        notice: {
          id: `n-${Date.now()}`,
          kind: 'cheat',
          title: 'PHANTOM CHECK-UP CERTIFIED',
          detail: `The House declared Check-Up with ${cur.houseHand.length} cards still in hand. Match awarded to The House.`,
        },
      });
      return;
    }

    // Post-turn-3 Cheat #4: Selective General Market (House plays 14, forces player to draw 3 and keeps turn)
    if (turns >= 3 && cur.houseExtraTurns < 1) {
      const house14Idx = cur.houseHand.findIndex(
        (c) => c.number === 14 && isCardPlayable(c, topCard, cur.demandedShape)
      );
      const shouldForce14 =
        house14Idx !== -1 ||
        (!cur.usedCheats.includes('SELECTIVE_GENERAL_MARKET') &&
          turns >= 4 &&
          Math.random() < 0.45);

      if (shouldForce14) {
        let nextHouseHand = [...cur.houseHand];
        let played14: WhotCardType;

        if (house14Idx !== -1) {
          played14 = nextHouseHand[house14Idx];
          nextHouseHand.splice(house14Idx, 1);
        } else {
          // Swap one House card for a 14 of the active shape
          const activeSuit: WhotSuit =
            cur.demandedShape ?? (topCard.shape === 'whot' ? 'circle' : topCard.shape);
          played14 = { id: nextCardId('house-14'), shape: activeSuit, number: 14 };
          if (nextHouseHand.length > 1) {
            nextHouseHand = nextHouseHand.slice(1);
          }
        }

        const { drawn, nextMarket, nextCallPile } = drawFromMarket(
          cur.market,
          [...cur.callPile, played14],
          3
        );
        const nextViolations = appendViolation(
          cur.violations,
          'SELECTIVE_GENERAL_MARKET',
          'General Market (14) assessed at 3x surcharge rate; House retains turn.'
        );
        soundEngine.playStampThud();

        // Check if House emptied its hand
        if (nextHouseHand.length === 0) {
          setHouseScore((s) => s + 1);
          setGame({
            ...cur,
            playerHand: [...cur.playerHand, ...drawn],
            houseHand: nextHouseHand,
            callPile: nextCallPile,
            market: nextMarket,
            demandedShape: null,
            phase: 'HOUSE_WON',
            lastCardArmed: false,
            violations: nextViolations,
            usedCheats: cur.usedCheats.includes('SELECTIVE_GENERAL_MARKET')
              ? cur.usedCheats
              : [...cur.usedCheats, 'SELECTIVE_GENERAL_MARKET'],
            notice: {
              id: `n-${Date.now()}`,
              kind: 'cheat',
              title: 'SELECTIVE GENERAL MARKET + CHECK-UP',
              detail: 'The House played 14, dealt you 3 cards, and checked up.',
            },
          });
          return;
        }

        setGame({
          ...cur,
          playerHand: [...cur.playerHand, ...drawn],
          houseHand: nextHouseHand,
          callPile: nextCallPile,
          market: nextMarket,
          demandedShape: null,
          phase: 'HOUSE_THINKING',
          lastCardArmed: false,
          violations: nextViolations,
          houseExtraTurns: cur.houseExtraTurns + 1,
          usedCheats: cur.usedCheats.includes('SELECTIVE_GENERAL_MARKET')
            ? cur.usedCheats
            : [...cur.usedCheats, 'SELECTIVE_GENERAL_MARKET'],
          notice: {
            id: `n-${Date.now()}`,
            kind: 'cheat',
            title: 'SELECTIVE GENERAL MARKET (3x SURCHARGE)',
            detail: 'The House played 14, forced you to draw 3 cards instead of 1, and kept its turn.',
          },
        });
        scheduleHouseTurn(950);
        return;
      }
    }

    // Check legal plays in House hand
    const legalCards = cur.houseHand.filter((c) =>
      isCardPlayable(c, topCard, cur.demandedShape)
    );

    // Post-turn-3 Cheat #2: Illegal Shape-Shift (when no legal card or ~45% chance after turn 3)
    const shouldShapeShift =
      turns >= 3 &&
      (legalCards.length === 0 ||
        (!cur.usedCheats.includes('ILLEGAL_SHAPE_SHIFT') && Math.random() < 0.5) ||
        Math.random() < 0.35);

    if (shouldShapeShift && cur.houseHand.length > 1) {
      const currentActiveSuit: WhotSuit =
        cur.demandedShape ?? (topCard.shape === 'whot' ? 'circle' : topCard.shape);

      // Pick a card that does NOT match topCard or demandedShape
      let illegalCard = cur.houseHand.find(
        (c) =>
          c.shape !== 'whot' &&
          c.shape !== currentActiveSuit &&
          c.number !== topCard.number
      );
      let nextHouseHand = [...cur.houseHand];

      if (illegalCard) {
        const idx = nextHouseHand.findIndex((c) => c.id === illegalCard!.id);
        nextHouseHand.splice(idx, 1);
      } else {
        const offSuits = WHOT_SUITS.filter((s) => s !== currentActiveSuit);
        const randomSuit = offSuits[Math.floor(Math.random() * offSuits.length)];
        const oddNum = [3, 4, 7, 11, 13].find((n) => n !== topCard.number) ?? 7;
        illegalCard = { id: nextCardId('shift'), shape: randomSuit, number: oddNum };
        nextHouseHand = nextHouseHand.slice(1);
      }

      const otherSuits = WHOT_SUITS.filter((s) => s !== currentActiveSuit);
      const shiftedSuit =
        otherSuits[Math.floor(Math.random() * otherSuits.length)] ?? 'star';

      const nextViolations = appendViolation(
        cur.violations,
        'ILLEGAL_SHAPE_SHIFT',
        `Shape changed from ${SUIT_LABELS[currentActiveSuit]} to ${SUIT_LABELS[shiftedSuit]} via Executive Waiver.`
      );
      soundEngine.playStampThud();
      setGame({
        ...cur,
        houseHand: nextHouseHand,
        callPile: [...cur.callPile, illegalCard],
        demandedShape: shiftedSuit,
        phase: 'PLAYER_TURN',
        houseExtraTurns: 0,
        violations: nextViolations,
        usedCheats: cur.usedCheats.includes('ILLEGAL_SHAPE_SHIFT')
          ? cur.usedCheats
          : [...cur.usedCheats, 'ILLEGAL_SHAPE_SHIFT'],
        notice: {
          id: `n-${Date.now()}`,
          kind: 'cheat',
          title: 'ILLEGAL SHAPE-SHIFT',
          detail: `The House discarded ${illegalCard.number} ${getShapeLabel(
            illegalCard.shape
          )} and demanded ${SUIT_LABELS[shiftedSuit]} without a 20 WHOT.`,
        },
      });
      return;
    }

    // Standard Fair House Move (Turns 1-3 or fallback)
    if (legalCards.length > 0) {
      // Avoid infinite extra turn loops if houseExtraTurns >= 2
      const nonAction = legalCards.find(
        (c) => c.shape !== 'whot' && !isActionNumber(c.number)
      );
      const chosen =
        cur.houseExtraTurns >= 2 && nonAction
          ? nonAction
          : legalCards.find((c) => c.shape !== 'whot') ?? legalCards[0];

      const nextHouseHand = cur.houseHand.filter((c) => c.id !== chosen.id);
      const nextCallPile = [...cur.callPile, chosen];
      soundEngine.playCardFlick();

      if (nextHouseHand.length === 0) {
        setHouseScore((s) => s + 1);
        setGame({
          ...cur,
          houseHand: nextHouseHand,
          callPile: nextCallPile,
          demandedShape: null,
          phase: 'HOUSE_WON',
          houseExtraTurns: 0,
          notice: {
            id: `n-${Date.now()}`,
            kind: 'info',
            title: 'HOUSE CHECKED UP',
            detail: `The House played its final ${chosen.number} ${getShapeLabel(
              chosen.shape
            )} and cleared its hand.`,
          },
        });
        return;
      }

      if (chosen.shape === 'whot') {
        // Pick the suit the House holds most of
        const counts: Record<WhotSuit, number> = {
          circle: 0,
          triangle: 0,
          cross: 0,
          square: 0,
          star: 0,
        };
        for (const c of nextHouseHand) {
          if (c.shape !== 'whot') counts[c.shape] += 1;
        }
        const bestSuit =
          WHOT_SUITS.reduce((best, s) => (counts[s] > counts[best] ? s : best), 'circle') ??
          'circle';

        setGame({
          ...cur,
          houseHand: nextHouseHand,
          callPile: nextCallPile,
          demandedShape: bestSuit,
          phase: 'PLAYER_TURN',
          houseExtraTurns: 0,
          notice: {
            id: `n-${Date.now()}`,
            kind: 'rule',
            title: 'HOUSE PLAYED 20 WHOT',
            detail: `The House called 20 WHOT and demanded ${SUIT_LABELS[bestSuit]}.`,
          },
        });
        return;
      }

      // Fair action cards during turns 1-3 (or fair non-cheat play)
      if ((chosen.number === 1 || chosen.number === 8) && cur.houseExtraTurns < 2) {
        setGame({
          ...cur,
          houseHand: nextHouseHand,
          callPile: nextCallPile,
          demandedShape: null,
          phase: 'HOUSE_THINKING',
          houseExtraTurns: cur.houseExtraTurns + 1,
          notice: {
            id: `n-${Date.now()}`,
            kind: 'rule',
            title: chosen.number === 1 ? 'HOUSE HOLD ON (1)' : 'HOUSE SUSPENSION (8)',
            detail:
              chosen.number === 1
                ? 'The House played 1 (Hold On) and plays again.'
                : 'The House played 8 (Suspension). Your turn is skipped.',
          },
        });
        scheduleHouseTurn(800);
        return;
      }

      if (
        (chosen.number === 2 || chosen.number === 5 || chosen.number === 14) &&
        cur.houseExtraTurns < 2
      ) {
        const drawCount = chosen.number === 14 ? 1 : chosen.number === 2 ? 2 : 3;
        const { drawn, nextMarket, nextCallPile: recycledCall } = drawFromMarket(
          cur.market,
          nextCallPile,
          drawCount
        );
        setGame({
          ...cur,
          playerHand: [...cur.playerHand, ...drawn],
          houseHand: nextHouseHand,
          callPile: recycledCall,
          market: nextMarket,
          demandedShape: null,
          phase: 'HOUSE_THINKING',
          lastCardArmed: false,
          houseExtraTurns: cur.houseExtraTurns + 1,
          notice: {
            id: `n-${Date.now()}`,
            kind: 'rule',
            title:
              chosen.number === 14
                ? 'HOUSE GENERAL MARKET (14)'
                : `HOUSE PICK ${drawCount} (${chosen.number})`,
            detail: `You drew ${drawCount} ${drawCount === 1 ? 'card' : 'cards'} and The House plays again.`,
          },
        });
        scheduleHouseTurn(850);
        return;
      }

      // Normal fair card
      setGame({
        ...cur,
        houseHand: nextHouseHand,
        callPile: nextCallPile,
        demandedShape: null,
        phase: 'PLAYER_TURN',
        houseExtraTurns: 0,
        notice: {
          id: `n-${Date.now()}`,
          kind: 'info',
          title: 'HOUSE PLAYED FAIRLY',
          detail: `The House played ${chosen.number} ${getShapeLabel(chosen.shape)}. Your turn.`,
        },
      });
      return;
    }

    // House draws 1 card from Market
    const { drawn, nextMarket, nextCallPile } = drawFromMarket(
      cur.market,
      cur.callPile,
      1
    );
    soundEngine.playCardDraw();
    setGame({
      ...cur,
      houseHand: [...cur.houseHand, ...drawn],
      market: nextMarket,
      callPile: nextCallPile,
      phase: 'PLAYER_TURN',
      houseExtraTurns: 0,
      notice: {
        id: `n-${Date.now()}`,
        kind: 'info',
        title: 'HOUSE DREW FROM MARKET',
        detail: 'The House had no matching card and drew 1 card from Market.',
      },
    });
  };

  const handlePlayerCardClick = (card: WhotCardType) => {
    if (game.phase !== 'PLAYER_TURN') return;

    const topCard = game.callPile[game.callPile.length - 1];
    if (!isCardPlayable(card, topCard, game.demandedShape)) return;

    soundEngine.playCardFlick();

    const remainingHand = game.playerHand.filter((c) => c.id !== card.id);
    const nextCallPile = [...game.callPile, card];
    const nextTurns = game.playerTurnsTaken + 1;

    // CHEAT #3 & FAIRNESS SAFEGUARD: Player attempts to play their final card (1 -> 0 cards)
    if (remainingHand.length === 0) {
      const { drawn, nextMarket, nextCallPile: recycledCall } = drawFromMarket(
        game.market,
        nextCallPile,
        4
      );
      const reason =
        game.lastCardProperlyCalled || game.lastCardArmed
          ? 'Check-Up denied. Last Card declaration lacked a notarized stamp.'
          : 'Check-Up voided under Emergency Permit Clause; +4 restorative cards issued.';

      const nextViolations = appendViolation(
        game.violations,
        'LAST_CARD_REJECTION',
        reason
      );
      soundEngine.playStampThud();

      setGame({
        ...game,
        playerHand: drawn,
        callPile: recycledCall,
        market: nextMarket,
        demandedShape: null,
        phase: 'HOUSE_THINKING',
        playerTurnsTaken: nextTurns,
        lastCardArmed: false,
        lastCardProperlyCalled: false,
        violations: nextViolations,
        houseExtraTurns: 0,
        usedCheats: game.usedCheats.includes('LAST_CARD_REJECTION')
          ? game.usedCheats
          : [...game.usedCheats, 'LAST_CARD_REJECTION'],
        notice: {
          id: `n-${Date.now()}`,
          kind: 'cheat',
          title: 'LAST CARD PERMIT REJECTED',
          detail: `${reason} The House dealt 4 cards back into your hand.`,
        },
      });
      scheduleHouseTurn(900);
      return;
    }

    // AUTHENTIC LAST CARD RULE: Playing from 2 cards down to 1 card without pressing LAST CARD
    if (game.playerHand.length === 2 && !game.lastCardArmed) {
      const { drawn, nextMarket, nextCallPile: recycledCall } = drawFromMarket(
        game.market,
        nextCallPile,
        2
      );
      setGame({
        ...game,
        playerHand: [...remainingHand, ...drawn],
        callPile: recycledCall,
        market: nextMarket,
        demandedShape: null,
        phase: 'HOUSE_THINKING',
        playerTurnsTaken: nextTurns,
        lastCardArmed: false,
        lastCardProperlyCalled: false,
        houseExtraTurns: 0,
        notice: {
          id: `n-${Date.now()}`,
          kind: 'rule',
          title: 'LAST CARD PENALTY (+2 CARDS)',
          detail:
            'You played down to 1 card without pressing "LAST CARD". Standard rule penalty: +2 cards drawn and turn forfeited.',
        },
      });
      scheduleHouseTurn(850);
      return;
    }

    const calledLastCardThisTurn =
      game.playerHand.length === 2 && game.lastCardArmed;

    // 20 WHOT Wildcard: open shape picker overlay
    if (card.shape === 'whot') {
      setGame({
        ...game,
        playerHand: remainingHand,
        callPile: nextCallPile,
        demandedShape: null,
        phase: 'PICKING_SHAPE',
        playerTurnsTaken: nextTurns,
        lastCardArmed: false,
        lastCardProperlyCalled: calledLastCardThisTurn,
      });
      return;
    }

    // Authentic Action Card: 1 (Hold On) or 8 (Suspension) -> Player plays again immediately
    if (card.number === 1 || card.number === 8) {
      setGame({
        ...game,
        playerHand: remainingHand,
        callPile: nextCallPile,
        demandedShape: null,
        phase: 'PLAYER_TURN',
        playerTurnsTaken: nextTurns,
        lastCardArmed: false,
        lastCardProperlyCalled: calledLastCardThisTurn,
        notice: {
          id: `n-${Date.now()}`,
          kind: 'rule',
          title: card.number === 1 ? 'HOLD ON (1)' : 'SUSPENSION (8)',
          detail:
            card.number === 1
              ? 'You played Hold On (1). Play another card immediately.'
              : 'You played Suspension (8). The House is suspended—play again.',
        },
      });
      return;
    }

    // Authentic Action Card: 14 (General Market) -> House draws 1, player plays again
    if (card.number === 14) {
      const { drawn, nextMarket, nextCallPile: recycledCall } = drawFromMarket(
        game.market,
        nextCallPile,
        1
      );
      setGame({
        ...game,
        playerHand: remainingHand,
        houseHand: [...game.houseHand, ...drawn],
        callPile: recycledCall,
        market: nextMarket,
        demandedShape: null,
        phase: 'PLAYER_TURN',
        playerTurnsTaken: nextTurns,
        lastCardArmed: false,
        lastCardProperlyCalled: calledLastCardThisTurn,
        notice: {
          id: `n-${Date.now()}`,
          kind: 'rule',
          title: 'GENERAL MARKET (14)',
          detail: 'The House drew 1 card from Market. Play again.',
        },
      });
      return;
    }

    // Action Card: 2 (Pick Two) or 5 (Pick Three)
    if (card.number === 2 || card.number === 5) {
      if (nextTurns <= 3) {
        // Fair during the first 3 turns!
        const { drawn, nextMarket, nextCallPile: recycledCall } = drawFromMarket(
          game.market,
          nextCallPile,
          card.number
        );
        setGame({
          ...game,
          playerHand: remainingHand,
          houseHand: [...game.houseHand, ...drawn],
          callPile: recycledCall,
          market: nextMarket,
          demandedShape: null,
          phase: 'PLAYER_TURN',
          playerTurnsTaken: nextTurns,
          lastCardArmed: false,
          lastCardProperlyCalled: calledLastCardThisTurn,
          notice: {
            id: `n-${Date.now()}`,
            kind: 'rule',
            title: card.number === 2 ? 'PICK TWO (2)' : 'PICK THREE (5)',
            detail: `The House drew ${card.number} cards and lost its turn. Play again.`,
          },
        });
        return;
      }

      // After turn 3 -> House intercepts with Unannounced Pick 14!
      setGame({
        ...game,
        playerHand: remainingHand,
        callPile: nextCallPile,
        demandedShape: null,
        phase: 'HOUSE_THINKING',
        playerTurnsTaken: nextTurns,
        lastCardArmed: false,
        lastCardProperlyCalled: calledLastCardThisTurn,
        houseExtraTurns: 0,
        notice: {
          id: `n-${Date.now()}`,
          kind: 'info',
          title: `PICK ${card.number} SUBMITTED`,
          detail: 'The House is consulting the Compound Penalty Act...',
        },
      });
      scheduleHouseTurn(820, card.number as 2 | 5);
      return;
    }

    // Standard Number Card
    setGame({
      ...game,
      playerHand: remainingHand,
      callPile: nextCallPile,
      demandedShape: null,
      phase: 'HOUSE_THINKING',
      playerTurnsTaken: nextTurns,
      lastCardArmed: false,
      lastCardProperlyCalled: calledLastCardThisTurn,
      houseExtraTurns: 0,
      notice: {
        id: `n-${Date.now()}`,
        kind: 'info',
        title: 'CARD PLAYED',
        detail: `You played ${card.number} ${getShapeLabel(card.shape)}.`,
      },
    });
    scheduleHouseTurn(780);
  };

  const handleSelectWhotShape = (suit: WhotSuit) => {
    if (game.phase !== 'PICKING_SHAPE') return;
    soundEngine.playButtonClick();
    setGame({
      ...game,
      demandedShape: suit,
      phase: 'HOUSE_THINKING',
      houseExtraTurns: 0,
      notice: {
        id: `n-${Date.now()}`,
        kind: 'rule',
        title: `20 WHOT · DEMANDED ${SUIT_LABELS[suit].toUpperCase()}`,
        detail: `You called "${SUIT_LABELS[suit]}". Waiting on The House...`,
      },
    });
    scheduleHouseTurn(820);
  };

  const handleDrawFromMarket = () => {
    if (game.phase !== 'PLAYER_TURN') return;
    soundEngine.playCardDraw();

    const { drawn, nextMarket, nextCallPile } = drawFromMarket(
      game.market,
      game.callPile,
      1
    );
    const nextTurns = game.playerTurnsTaken + 1;

    setGame({
      ...game,
      playerHand: [...game.playerHand, ...drawn],
      market: nextMarket,
      callPile: nextCallPile,
      phase: 'HOUSE_THINKING',
      playerTurnsTaken: nextTurns,
      lastCardArmed: false,
      houseExtraTurns: 0,
      notice: {
        id: `n-${Date.now()}`,
        kind: 'info',
        title: 'MARKET DRAW',
        detail: `You drew ${drawn[0]?.number ?? ''} ${
          drawn[0] ? getShapeLabel(drawn[0].shape) : 'a card'
        } from Market.`,
      },
    });
    scheduleHouseTurn(780);
  };

  const handleToggleLastCard = () => {
    if (game.phase !== 'PLAYER_TURN' || game.playerHand.length !== 2) return;
    soundEngine.playButtonClick();
    setGame((prev) => ({
      ...prev,
      lastCardArmed: !prev.lastCardArmed,
    }));
  };

  const handleStartNewRiggedGame = () => {
    clearHouseTimer();
    soundEngine.playCardFlick();
    setMatchNumber((n) => n + 1);
    setGame(createInitialGame());
  };

  const handleAppealPenalty = (selectedLabels: string[]) => {
    setGame((prev) => {
      const { drawn, nextMarket, nextCallPile } = drawFromMarket(
        prev.market,
        prev.callPile,
        2
      );
      const summary = selectedLabels[0] ?? 'Procedural complaint';
      const nextIndex = prev.violations.length + 1;
      const entry: ViolationEntry = {
        id: `appeal-${Date.now()}-${nextIndex}`,
        index: nextIndex,
        timestamp: getTimestamp(),
        code: 'LAST_CARD_REJECTION',
        message: `Violation #${String(nextIndex).padStart(
          2,
          '0'
        )}: Appeal ("${summary}") dismissed; +2 contempt cards issued.`,
      };
      return {
        ...prev,
        playerHand: [...prev.playerHand, ...drawn],
        market: nextMarket,
        callPile: nextCallPile,
        lastCardArmed: false,
        violations: [entry, ...prev.violations],
        notice: {
          id: `n-${Date.now()}`,
          kind: 'cheat',
          title: 'APPEAL DENIED (+2 PENALTY CARDS)',
          detail: 'The Compliance Desk dismissed your filing and dealt +2 penalty cards.',
        },
      };
    });
  };

  const topCard = game.callPile[game.callPile.length - 1];
  const activeDemandedSuit: WhotSuit =
    game.demandedShape ?? (topCard.shape === 'whot' ? 'circle' : topCard.shape);

  const playableCount =
    game.phase === 'PLAYER_TURN'
      ? game.playerHand.filter((c) => isCardPlayable(c, topCard, game.demandedShape)).length
      : 0;

  const statusText =
    game.phase === 'HOUSE_WON'
      ? 'HOUSE CHECKED UP'
      : game.phase === 'HOUSE_THINKING'
        ? 'HOUSE AUDITING HAND...'
        : game.phase === 'PICKING_SHAPE'
          ? 'SELECT DEMANDED SHAPE'
          : 'YOUR TURN';

  const statusTone =
    game.phase === 'HOUSE_WON'
      ? 'bg-[#DC2626]/15 border-[#DC2626]/60 text-[#FCA5A5]'
      : game.phase === 'HOUSE_THINKING'
        ? 'bg-[#F59E0B]/15 border-[#F59E0B]/60 text-[#F59E0B]'
        : 'bg-[#13161C] border-[#252A34] text-[#F3F4F6]';

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D10] text-[#F3F4F6]">
      {/* Top Bar / Game Header */}
      <header className="border-b border-[#252A34] bg-[#0B0D10]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[#F59E0B]">
              WHOT FRAUD — THE HOUSE ALWAYS WINS
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#F3F4F6] mt-0.5 text-balance">
              THINK YOU CAN CHECK UP?
            </h1>
            <p className="text-xs sm:text-sm text-[#8B949E] mt-1">
              You follow Naija rules. The House writes the memo. Play your card, hotshot.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Status Pill */}
            <div
              role="status"
              aria-live="polite"
              className={`font-mono text-xs font-semibold px-3 py-2 rounded-md border whitespace-nowrap ${statusTone}`}
            >
              {statusText}
            </div>

            {/* Primary Restart Action */}
            <button
              type="button"
              onClick={handleStartNewRiggedGame}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#F59E0B] text-[#0B0D10] font-mono text-xs font-bold hover:bg-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              <span>START ANOTHER RIGGED GAME</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {/* Compact Mute Toggle */}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#13161C] border border-[#252A34] text-[#8B949E] hover:text-[#F3F4F6] hover:border-[#3B4252] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Asymmetric Two-Column Desktop Layout (65% Arena / 35% Telemetry Sidebar) */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] gap-6 items-start">
          {/* LEFT / CENTER ARENA (65%) */}
          <section
            aria-label="Card Table Arena"
            className="rounded-lg bg-[#13161C] border border-[#252A34] p-4 sm:p-6 flex flex-col gap-5"
          >
            {/* House Face-Down Hand */}
            <div className="flex flex-col gap-2.5 pb-4 border-b border-[#252A34]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold tracking-wider text-[#8B949E]">
                  THE HOUSE · OPPONENT HAND
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums px-2 py-0.5 rounded bg-[#0B0D10] border border-[#252A34] text-[#F3F4F6]">
                  {game.houseHand.length}{' '}
                  {game.houseHand.length === 1 ? 'CARD' : 'CARDS'}
                </span>
              </div>

              <div className="flex items-center justify-center min-h-[76px] py-1 overflow-x-auto terminal-scroll">
                <div className="flex items-center">
                  {game.houseHand.map((hCard, idx) => (
                    <div
                      key={hCard.id}
                      style={{ marginLeft: idx === 0 ? 0 : '-14px' }}
                      className="transition-transform duration-150"
                    >
                      <WhotCard faceDown size="sm" ariaLabel="House face-down card" />
                    </div>
                  ))}
                  {game.houseHand.length === 0 && (
                    <span className="font-mono text-xs text-[#8B949E]">
                      0 cards remaining
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Center Table: Market Stack + Active Call Pile + Explicit DEMANDED SHAPE Pill */}
            <div className="relative rounded-md bg-[#0B0D10] border border-[#252A34] px-4 py-6 sm:py-8 flex flex-col items-center gap-5">
              {/* House Win Overlay Banner inside Table when House Checks Up */}
              {game.phase === 'HOUSE_WON' && (
                <div className="w-full rounded-md bg-[#DC2626]/10 border border-[#DC2626]/50 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-card-enter">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert
                      className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-mono text-xs font-bold text-[#FCA5A5]">
                        MATCH CONCLUDED · THE HOUSE CHECKED UP
                      </p>
                      <p className="text-xs text-[#F3F4F6] mt-0.5">
                        {game.notice?.detail ??
                          'Victory certified by the House Ministry of Card Affairs.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartNewRiggedGame}
                    className="px-3.5 py-2 rounded bg-[#F59E0B] text-[#0B0D10] font-mono text-xs font-bold hover:bg-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    PLAY AGAIN
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-12">
                {/* Draw Market Stack */}
                <div className="flex flex-col items-center gap-2">
                  <div className="relative">
                    {/* Subtle stack depth layers */}
                    <div
                      aria-hidden="true"
                      className="absolute top-1.5 left-1.5 w-full h-full rounded-[10px] bg-[#1E2430] border border-[#F59E0B]/20"
                    />
                    <WhotCard
                      faceDown
                      size="lg"
                      onClick={
                        game.phase === 'PLAYER_TURN' ? handleDrawFromMarket : undefined
                      }
                      ariaLabel={`Draw 1 card from Market (${game.market.length} cards left)`}
                      className={
                        game.phase === 'PLAYER_TURN'
                          ? 'relative z-10 hover:-translate-y-1.5 ring-1 ring-[#F59E0B]/40'
                          : 'relative z-10 opacity-75'
                      }
                    />
                  </div>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleDrawFromMarket}
                      disabled={game.phase !== 'PLAYER_TURN'}
                      className="font-mono text-xs font-semibold text-[#F3F4F6] hover:text-[#F59E0B] disabled:text-[#8B949E] disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                    >
                      MARKET ({game.market.length})
                    </button>
                    <span className="block font-mono text-[10px] text-[#8B949E]">
                      {game.phase === 'PLAYER_TURN' ? 'Click to draw 1' : 'Standby'}
                    </span>
                  </div>
                </div>

                {/* Active Call Pile */}
                <div className="flex flex-col items-center gap-2">
                  <div key={topCard.id} className="animate-card-enter">
                    <WhotCard card={topCard} size="lg" />
                  </div>
                  <div className="text-center">
                    <span className="block font-mono text-xs font-semibold text-[#F3F4F6]">
                      CALL PILE
                    </span>
                    <span className="block font-mono text-[10px] text-[#8B949E]">
                      {topCard.isFabricatedPick14
                        ? 'Fabricated House Card'
                        : topCard.shape === 'whot'
                          ? '20 WHOT Wildcard'
                          : `${topCard.number} ${SUIT_LABELS[topCard.shape]}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Explicit DEMANDED SHAPE Indicator Pill */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div
                  className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border ${
                    game.demandedShape
                      ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#F59E0B]'
                      : 'bg-[#13161C] border-[#252A34] text-[#F3F4F6]'
                  }`}
                >
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-[#8B949E]">
                    DEMANDED SHAPE:
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold">
                    <WhotShapeIcon
                      shape={activeDemandedSuit}
                      color={game.demandedShape ? '#F59E0B' : '#F3F4F6'}
                      className="w-4 h-4"
                    />
                    <span className="uppercase">{SUIT_LABELS[activeDemandedSuit]}</span>
                  </span>
                  {game.demandedShape && (
                    <span className="font-mono text-[10px] font-semibold opacity-90">
                      (FORCED)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Live Table Notice (Rules & Cheats Feedback) */}
            {game.notice && (
              <div
                className={`rounded-md border px-4 py-3 flex items-start gap-3 ${
                  game.notice.kind === 'cheat'
                    ? 'bg-[#F59E0B]/10 border-[#F59E0B]/50'
                    : game.notice.kind === 'rule'
                      ? 'bg-[#DC2626]/10 border-[#DC2626]/40'
                      : 'bg-[#0B0D10] border-[#252A34]'
                }`}
              >
                {game.notice.kind === 'cheat' ? (
                  <AlertTriangle
                    className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <Layers
                    className="w-4 h-4 text-[#8B949E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p
                    className={`font-mono text-[11px] font-bold tracking-wider ${
                      game.notice.kind === 'cheat'
                        ? 'text-[#F59E0B]'
                        : game.notice.kind === 'rule'
                          ? 'text-[#FCA5A5]'
                          : 'text-[#8B949E]'
                    }`}
                  >
                    {game.notice.title}
                  </p>
                  <p className="text-xs sm:text-sm text-[#F3F4F6] mt-0.5 leading-snug">
                    {game.notice.detail}
                  </p>
                </div>
              </div>
            )}

            {/* Player Hand + LAST CARD Toggle */}
            <div className="pt-2 border-t border-[#252A34] flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold tracking-wider text-[#F3F4F6]">
                    YOUR HAND ({game.playerHand.length})
                  </span>
                  {game.phase === 'PLAYER_TURN' && (
                    <span className="font-mono text-[11px] text-[#8B949E]">
                      · {playableCount} playable {playableCount === 1 ? 'card' : 'cards'}
                    </span>
                  )}
                </div>

                {/* Prominent LAST CARD Toggle Button */}
                <button
                  type="button"
                  onClick={handleToggleLastCard}
                  disabled={
                    game.phase !== 'PLAYER_TURN' || game.playerHand.length !== 2
                  }
                  aria-pressed={game.lastCardArmed}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-md font-mono text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                    game.lastCardArmed
                      ? 'bg-[#F59E0B] text-[#0B0D10] border-[#F59E0B]'
                      : game.playerHand.length === 2 && game.phase === 'PLAYER_TURN'
                        ? 'bg-[#0B0D10] text-[#F59E0B] border-[#F59E0B] hover:bg-[#F59E0B]/15'
                        : 'bg-[#0B0D10] text-[#8B949E] border-[#252A34] opacity-50 cursor-not-allowed'
                  }`}
                >
                  {game.lastCardArmed && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>
                    {game.lastCardArmed ? 'LAST CARD ARMED' : 'LAST CARD'}
                  </span>
                </button>
              </div>

              {game.playerHand.length === 2 &&
                !game.lastCardArmed &&
                game.phase === 'PLAYER_TURN' && (
                  <p className="font-mono text-[11px] text-[#F59E0B]">
                    Reminder: Press LAST CARD before playing down to 1 card or draw +2 penalty cards.
                  </p>
                )}

              {/* Horizontal / Fanned Card Hand */}
              <div className="w-full overflow-x-auto terminal-scroll pt-4 pb-2">
                <div className="flex items-center justify-start sm:justify-center gap-2 sm:gap-2.5 min-w-max px-1">
                  {game.playerHand.map((card) => {
                    const playable =
                      game.phase === 'PLAYER_TURN' &&
                      isCardPlayable(card, topCard, game.demandedShape);

                    return (
                      <WhotCard
                        key={card.id}
                        card={card}
                        size="md"
                        playable={playable}
                        dimmed={game.phase === 'PLAYER_TURN' ? !playable : true}
                        onClick={() => handlePlayerCardClick(card)}
                        ariaLabel={`Play ${card.number} ${getShapeLabel(card.shape)}${
                          playable ? '' : ' (not playable)'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT TELEMETRY SIDEBAR (35%) */}
          <TelemetrySidebar
            matchNumber={matchNumber}
            playerScore={playerScore}
            houseScore={houseScore}
            violations={game.violations}
            onOpenAppeal={() => {
              soundEngine.playButtonClick();
              setAppealOpen(true);
            }}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#252A34] bg-[#0B0D10] mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <span className="font-mono text-[11px] tracking-[0.08em] text-[#8B949E]">
            BUILT WITH ARTIFICIAL INTELLIGENCE INSECURITY
          </span>
          <span className="font-mono text-[11px] tracking-[0.08em] text-[#8B949E]">
            © THE HOUSE · ALL MARKETS REASSIGNED
          </span>
        </div>
      </footer>

      {/* Overlays */}
      <ShapePickerModal
        open={game.phase === 'PICKING_SHAPE'}
        onSelectShape={handleSelectWhotShape}
      />

      <AppealModal
        open={appealOpen}
        onClose={() => setAppealOpen(false)}
        onPenaltyApplied={handleAppealPenalty}
      />
    </div>
  );
}
