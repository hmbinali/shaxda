import type { AiLevel } from "@shaxda/ai";
import type { GameState } from "@shaxda/game-engine";

let nextMove = 0;

/** Created only for development games. All times use RN's monotonic clock. */
export class AiMoveTiming {
  private readonly move = ++nextMove;
  private readonly startedAt = performance.now();
  private finishedAt?: number;
  private positions = 0;
  private longestSliceMs = 0;
  private busyMs = 0;
  private slices = 0;
  private firstSliceAt?: number;
  private menuResponseMs: number | null = null;

  constructor(
    private readonly level: AiLevel,
    private readonly phase: GameState["phase"],
  ) {}

  slice(positions: number, elapsed: number) {
    this.firstSliceAt ??= performance.now() - elapsed;
    this.positions += positions;
    this.busyMs += elapsed;
    this.slices++;
    this.longestSliceMs = Math.max(this.longestSliceMs, elapsed);
  }

  menuOpened(releasedAt: number) {
    const now = performance.now();
    if (
      !Number.isFinite(releasedAt) ||
      releasedAt < this.startedAt ||
      releasedAt > (this.finishedAt ?? now)
    )
      return;
    this.menuResponseMs = Math.max(this.menuResponseMs ?? 0, now - releasedAt);
    // The native layout callback may arrive after the move has been logged.
    if (__DEV__ && this.finishedAt !== undefined) {
      console.info(
        "[ai]",
        JSON.stringify({
          event: "menu",
          move: this.move,
          menuResponseMs: this.menuResponseMs,
        }),
      );
    }
  }

  finish(at: number) {
    this.finishedAt = at;
    if (__DEV__) {
      console.info(
        "[ai]",
        JSON.stringify({
          event: "move",
          move: this.move,
          level: this.level,
          phase: this.phase,
          positions: this.positions,
          wallMs: at - this.startedAt,
          // Waiting before the first slice; the search deadline starts after it.
          queuedMs: (this.firstSliceAt ?? at) - this.startedAt,
          longestSliceMs: this.longestSliceMs,
          busyMs: this.busyMs,
          slices: this.slices,
          menuResponseMs: this.menuResponseMs,
        }),
      );
    }
  }
}
