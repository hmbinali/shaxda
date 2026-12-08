import type {
  GameAction,
  GameState,
  JareLine,
  PlayerId,
  PointId,
} from "@shaxda/game-engine";
import type { BoardId, StoneId } from "@shaxda/shared/progression-view";

// The frozen board component API. See docs/mobile/board-api.md.
export interface BoardProps {
  state: GameState;
  selected: PointId | null;
  interactive: boolean;
  perspective?: PlayerId;
  onPointPress?: (point: PointId) => void;
  onCancelSelection?: () => void;
  lastAction?: {
    action: GameAction;
    formedJare: boolean;
    nonce: number;
  } | null;
  replayCue?: { action: GameAction; jareLines: readonly JareLine[] } | null;
  invalidNonce?: number;
  muted?: boolean;
  skin?: { board: BoardId; stones: StoneId };
  jareContext?: "repeatedJare" | "irmaan";
  captureTrayCenters?: Partial<Record<PlayerId, { x: number; y: number }>>;
  size?: number;
  accessibilityLabel?: string;
  /** The one seat this device plays. Without it, two players share the device. */
  viewer?: PlayerId;
}

export interface BoardSelection {
  selected: PointId | null;
  invalidNonce: number;
  onPointPress: (point: PointId) => void;
  onCancelSelection: () => void;
}
