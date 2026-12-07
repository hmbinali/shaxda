import { BOARD_VIEWBOX_SIZE, HIT_RADIUS, POINT_COORDS } from "@shaxda/board";
import { POINT_IDS, type PlayerId, type PointId } from "@shaxda/game-engine";

export function systemEdge(pageX: number, windowWidth: number) {
  "worklet";
  return pageX < 16 || pageX > windowWidth - 16;
}

export function hitRadius(size: number) {
  "worklet";
  return Math.max(22, (HIT_RADIUS * size) / BOARD_VIEWBOX_SIZE);
}

export function pointCenter(id: PointId, size: number, perspective: PlayerId) {
  "worklet";
  const { x, y } = POINT_COORDS[id];
  const scale = size / BOARD_VIEWBOX_SIZE;
  return perspective === "A"
    ? { x: x * scale, y: y * scale }
    : {
        x: (BOARD_VIEWBOX_SIZE - x) * scale,
        y: (BOARD_VIEWBOX_SIZE - y) * scale,
      };
}

export function nearestPoint(
  x: number,
  y: number,
  size: number,
  perspective: PlayerId,
  candidates?: readonly PointId[],
) {
  "worklet";
  if (x < 0 || y < 0 || x > size || y > size) return null;
  let nearest: PointId | null = null;
  let distance = hitRadius(size) ** 2;
  // Reanimated captures only identifiers in the body, so a default
  // parameter that names POINT_IDS is undefined on the UI thread.
  for (const id of candidates ?? POINT_IDS) {
    const center = pointCenter(id, size, perspective);
    const squared = (x - center.x) ** 2 + (y - center.y) ** 2;
    if (squared <= distance) {
      nearest = id;
      distance = squared;
    }
  }
  return nearest;
}
