import { BOARD_VIEWBOX_SIZE } from "@shaxda/board";
import type { JareLine, PlayerId, PointId } from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import type { Equipped } from "@shaxda/shared/progression-view";
import {
  Circle,
  drawAsImage,
  Group,
  ImageFormat,
  Line,
  Path,
  Rect,
  RoundedRect,
  Skia,
  Text,
  rect,
  rrect,
  type SkTypeface,
} from "@shopify/react-native-skia";
import type { ReactElement } from "react";
import { pointCenter } from "@/board/geometry";
import { resolveSkins } from "@/board/skins";
import { palette } from "@/theme/colors";
import { loadShareFonts, type ShareFonts } from "./shareFonts";

const SIZE = { width: 1080, height: 1350 };

export function shareLink(username: string | null) {
  return username === null ? "shaxda.app" : `shaxda.app/u/${username}`;
}

export function tile(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  return rrect(rect(x, y, width, height), radius, radius);
}

function Logo() {
  const frame = tile(0, 0, 100, 100, 22);
  return (
    <Group
      transform={[{ translateX: 84 }, { translateY: 84 }, { scale: 0.92 }]}
    >
      <RoundedRect rect={frame} color={palette.walnut} />
      <Group clip={frame}>
        <Path
          path="M110 14H24Q14 14 14 24V110 M110 36H44Q36 36 36 44V110 M110 58H63Q58 58 58 63V110 M80 14V58 M14 80H58"
          style="stroke"
          strokeWidth={5.5}
          strokeCap="round"
          color="#664028"
        />
        {[14, 36, 58].map((cy) => (
          <Group key={cy}>
            <Circle cx={80} cy={cy} r={8.6} color={palette.honey} />
            <Circle
              cx={80}
              cy={cy}
              r={8.6}
              style="stroke"
              strokeWidth={2.4}
              color={palette.walnut}
            />
          </Group>
        ))}
      </Group>
    </Group>
  );
}

export function ShareCardHeader({ fonts }: { fonts: ShareFonts }) {
  return (
    <>
      <Rect x={0} y={0} {...SIZE} color={palette.paper} />
      <Logo />
      <Text
        x={198}
        y={154}
        text={messages.so.appName}
        font={Skia.Font(fonts.display, 68)}
        color={palette.ink}
      />
    </>
  );
}

export function ShareInitial({
  username,
  face,
  cx,
  cy,
  radius,
  fontSize,
}: {
  username: string;
  face: SkTypeface;
  cx: number;
  cy: number;
  radius: number;
  fontSize: number;
}) {
  const initial = username[0].toUpperCase();
  const font = Skia.Font(face, fontSize);
  return (
    <>
      <Circle cx={cx} cy={cy} r={radius + 3} color={palette.honey} />
      <Circle cx={cx} cy={cy} r={radius} color={palette.walnut} />
      <Text
        x={cx - font.measureText(initial).width / 2}
        y={cy + Math.round(fontSize * 0.36)}
        text={initial}
        font={font}
        color={palette.maple}
      />
    </>
  );
}

export function fittedFont(
  face: SkTypeface,
  size: number,
  text: string,
  maxWidth: number,
) {
  const font = Skia.Font(face, size);
  const width = font.measureText(text).width;
  if (width > maxWidth) font.setSize((size * maxWidth) / width);
  return font;
}

/** Surface, completed jare lines and occupied points use the same board coordinates. */
export function BoardIllustration({
  equipped,
  pieces,
  jareLines,
  perspective = "A",
  x,
  y,
  size,
}: {
  equipped?: Equipped;
  pieces: Record<PlayerId, readonly PointId[]>;
  jareLines: readonly JareLine[];
  perspective?: PlayerId;
  x: number;
  y: number;
  size: number;
}) {
  const {
    board: { Surface },
    stones: { Stone },
  } = resolveSkins(equipped);
  const at = (point: PointId) =>
    pointCenter(point, BOARD_VIEWBOX_SIZE, perspective);
  return (
    <Group
      transform={[
        { translateX: x },
        { translateY: y },
        { scale: size / BOARD_VIEWBOX_SIZE },
      ]}
    >
      <Surface />
      {jareLines.map(([from, , to]) => (
        <Group key={from + to}>
          <Line
            p1={at(from)}
            p2={at(to)}
            strokeWidth={3.8}
            strokeCap="round"
            color="#2A1A1280"
          />
          <Line
            p1={at(from)}
            p2={at(to)}
            strokeWidth={2.9}
            strokeCap="round"
            color="#F0C06A"
          />
        </Group>
      ))}
      {(["A", "B"] as const).map((player) =>
        pieces[player].map((point) => {
          const center = at(point);
          return (
            <Stone
              key={point}
              player={player}
              cx={center.x}
              cy={center.y}
              scale={1}
            />
          );
        }),
      )}
    </Group>
  );
}

/** Offscreen image pixels are independent of the device's display density. */
export async function renderSharePng(
  card: (fonts: ShareFonts) => ReactElement,
): Promise<string> {
  const image = await drawAsImage(card(await loadShareFonts()), SIZE);
  if (!image) throw new Error("Could not snapshot the share card");
  try {
    const png = image.encodeToBase64(ImageFormat.PNG);
    if (!png) throw new Error("Could not encode the share PNG");
    return png;
  } finally {
    image.dispose();
  }
}
