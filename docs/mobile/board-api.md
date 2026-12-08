# Board component API

Status: frozen in M0 (2026-12-06). Lane L1 owns the board's
internals. Every other lane uses the board only through this API, so screens
can be built while L1 perfects drawing, motion, sound and haptics.

## Where it lives

- `@shaxda/board` (`packages/board`): pure TypeScript shared with the web.
  It holds `POINT_COORDS`, `BOARD_LINES`, `buildBoardView` and
  `mapPointClick`. It depends on `@shaxda/game-engine` only.
- `mobile/src/board/`: the React Native board. `index.ts` exports `Board`,
  `useBoardSelection` and the types below, and nothing else. Other lanes
  import only from `@/board` (that is, `mobile/src/board/index.ts`).

## `<Board>`

The board is **controlled**. It owns no game state: the screen passes the
position in, and the board reports taps out. Local play, AI play, online play,
replays and the tutorial all use the same component.

```ts
import type {
  GameAction,
  GameState,
  JareLine,
  PlayerId,
  PointId,
} from "@shaxda/game-engine";
import type { BoardId, StoneId } from "@shaxda/shared/progression-view";

export interface BoardProps {
  /** The position to draw. */
  state: GameState;
  /** The selected point, for a two-tap move. The screen owns it. */
  selected: PointId | null;
  /** False for replays, the opponent's turn and the end of a game. */
  interactive: boolean;
  /** Seat drawn at the bottom. Default "A". */
  perspective?: PlayerId;
  /** Called on every tap on a point, legal or not. */
  onPointPress?: (point: PointId) => void;
  /** Called on a tap off the points while something is selected. */
  onCancelSelection?: () => void;
  /** Animates the change into `state`. A new nonce replays the animation. */
  lastAction?: {
    action: GameAction;
    formedJare: boolean;
    nonce: number;
  } | null;
  /** Static highlights for the displayed replay frame. Default off. */
  replayCue?: { action: GameAction; jareLines: readonly JareLine[] } | null;
  /** A new nonce plays the "invalid" feedback (shake, haptic). */
  invalidNonce?: number;
  /** True silences the board's haptics and sounds. Default false. */
  muted?: boolean;
  /** Board and stone sets (G1b). Default "asal" and "qori". */
  skin?: { board: BoardId; stones: StoneId };
  /** A lesson or annotated position may identify its current jare. Only
   * lines in the shared board view receive the corresponding decoration. */
  jareContext?: "repeatedJare" | "irmaan";
  /** Tray centers keyed by seat, in logical pixels from the board's top-left
   * after layout. A removed stone flies to its own seat's tray (the acting
   * player's opponent). A missing tray uses that seat's board edge. Screens
   * may pass points outside the board. */
  captureTrayCenters?: Partial<Record<PlayerId, { x: number; y: number }>>;
  /** Side length in logical pixels. Default: the width of the parent. */
  size?: number;
  /** Somali label read by VoiceOver and TalkBack. */
  accessibilityLabel?: string;
  /** The one seat this device plays: the human against the computer, or
   * the player's own seat online. When the other seat wins, the board plays
   * the loss sound and haptic in place of the win cues. Leave it out when
   * two players share the device. Added 2026-12-08 (additive, optional). */
  viewer?: PlayerId;
}
```

### Rules every implementation keeps

1. **Taps only in M0.** Drag-to-move is an L1 addition behind the same props.
   It reports the same `onPointPress` calls, source point then target point,
   so screens never change.
2. **No rules in the board.** What a tap means comes from `mapPointClick`
   in `@shaxda/board`. Live highlights come from `buildBoardView`.
   A replay screen supplies its frame's highlights through `replayCue`.
3. **Hit areas.** Each point has a circle of at least 44 pt around it, built
   from `HIT_RADIUS` and scaled with `size`, even where the drawn socket is
   smaller.
4. **Feel.** The board calls `haptic()` and `playSound()` from
   `mobile/src/feel` for `lastAction` and `invalidNonce`. Screens never call
   them for board events. A `muted` board plays neither, and unmuting never
   replays an event it skipped. Replays mount muted and stay muted until the
   player turns sound on ([H3 §4.5](../specs/h3-replay-viewer.md#45-sound-motion-and-accessibility)).
5. **Accessibility.** Each point is an accessible element whose label
   gives the point name and what is on it, in Somali from `@shaxda/i18n`.
   The board respects Reduce Motion.
6. **Light theme only.** Colours come from `mobile/src/theme`.
7. **No imperative handle.** The board has no ref methods. Motion and feel
   run only from a new `lastAction` nonce. A screen that jumps, scrubs or
   steps backwards passes `lastAction: null`, and the board snaps to `state`
   without motion or feel.

### Replay highlights

Pass `replayCue={frame.cue}` on every replay position. Omit it or pass
`null` to turn off the overlay. A placement marks its point, a move marks
its origin and destination, and an initial removal or capture marks the
emptied socket. A resignation has no point mark. The board highlights exactly
the supplied completed jare lines and their points. These marks replace live
play hints while the cue is present.

The marks persist until the prop changes, including under Reduce Motion.
Changing the cue alone produces no animation, sound, haptic or announcement.
Forward steps may also supply a fresh `lastAction` for the usual feedback.

## `useBoardSelection`

The tap-to-action glue that every playable screen needs. It wraps
`mapPointClick` so that selection state lives in one place.

```ts
export function useBoardSelection(
  state: GameState,
  options: {
    /** Called with a legal action. The screen applies it or sends it. */
    onAction: (action: GameAction) => void;
    /** Defaults to true. */
    enabled?: boolean;
  },
): {
  selected: PointId | null;
  invalidNonce: number;
  onPointPress: (point: PointId) => void;
  onCancelSelection: () => void;
};
```

The hook clears `selected` whenever `state` changes. An invalid tap raises
`invalidNonce` and keeps the selection, the same way the web board behaves.

## Changing this API

The API is additive only. Adding an optional prop is an L1 change, recorded
here. Renaming or removing a prop, or changing what a prop means, is a
contract change: the integrator approves it and every lane rebases.
