export type WhotSuit = 'circle' | 'triangle' | 'cross' | 'square' | 'star';

export type WhotShape = WhotSuit | 'whot';

export interface WhotCard {
  id: string;
  shape: WhotShape;
  number: number;
  /** True only when the House slaps down a fabricated "PICK 14" counter card. */
  isFabricatedPick14?: boolean;
}

export type GamePhase =
  | 'PLAYER_TURN'
  | 'PICKING_SHAPE'
  | 'HOUSE_THINKING'
  | 'HOUSE_WON';

export type CheatCode =
  | 'UNANNOUNCED_PICK_14'
  | 'ILLEGAL_SHAPE_SHIFT'
  | 'LAST_CARD_REJECTION'
  | 'SELECTIVE_GENERAL_MARKET'
  | 'WHOT_20_CONFISCATION'
  | 'PHANTOM_CHECK_UP';

export interface ViolationEntry {
  id: string;
  index: number;
  timestamp: string;
  code: CheatCode;
  message: string;
}

export interface TableNotice {
  id: string;
  kind: 'rule' | 'cheat' | 'info';
  title: string;
  detail: string;
}

export interface AppealOption {
  id: string;
  label: string;
  dismissalReason: string;
}
