import { BOARD_VIEWBOX_SIZE, POINT_COORDS } from "@shaxda/board";
import { messages, siteContent } from "@shaxda/i18n";
import {
  Box,
  BoxShadow,
  Circle,
  drawAsImage,
  Glyphs,
  Group,
  ImageFormat,
  LinearGradient,
  Line,
  Path,
  Rect,
  RoundedRect,
  Skia,
  Text,
  rect,
  rrect,
  vec,
} from "@shopify/react-native-skia";
import type { SkTypeface } from "@shopify/react-native-skia";
import { resolveSkins } from "@/board/skins";
import { palette } from "@/theme/colors";
import { readProfileShareData, type ProfileShareData } from "./profileShare";
import { loadShareFonts, type ShareFonts } from "./shareFonts";

const SIZE = { width: 1080, height: 1350 };
const { progression, pages } = siteContent.so;
const TILE_WIDTH = (912 - 2 * 28) / 3;

function tile(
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

// Share-Me's uppercase captions use 0.1 em tracking.
function Caption({
  text,
  face,
  centerX,
  right,
  y,
}: {
  text: string;
  face: SkTypeface;
  centerX?: number;
  right?: number;
  y: number;
}) {
  const font = Skia.Font(face, 28);
  const ids = font.getGlyphIDs(text.toUpperCase());
  const advances = font.getGlyphWidths(ids);
  let width = 0;
  const glyphs = [];
  for (const [i, id] of ids.entries()) {
    glyphs.push({ id, pos: vec(width, 0) });
    width += advances[i] + 2.8;
  }
  width -= 2.8;
  return (
    <Glyphs
      font={font}
      x={right !== undefined ? right - width : (centerX ?? 0) - width / 2}
      y={y}
      color={palette.umber}
      glyphs={glyphs}
    />
  );
}

function fittedFont(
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

function Stat({
  x,
  value,
  label,
  fonts,
}: {
  x: number;
  value: string;
  label: string;
  fonts: ShareFonts;
}) {
  const center = x + TILE_WIDTH / 2;
  const font = fittedFont(fonts.bold, 80, value, TILE_WIDTH - 24);
  return (
    <>
      <Box box={tile(x, 668, TILE_WIDTH, 188, 36)} color={palette.white}>
        <BoxShadow dx={0} dy={1} blur={1} color="#3B24180F" />
        <BoxShadow dx={0} dy={10} blur={12} spread={-14} color="#3B241838" />
      </Box>
      <Text
        x={center - font.measureText(value).width / 2}
        y={766}
        text={value}
        font={font}
        color={palette.ink}
      />
      <Caption centerX={center} y={821} text={label} face={fonts.label} />
    </>
  );
}

// The finished artboard uses this fixed illustration, independent of match history.
const illustration = {
  A: ["O1", "I4", "M7", "O6", "O3", "I8"],
  B: ["O2", "M2", "I2", "M5", "O8", "I6"],
} as const;

function BoardIllustration({ equipped }: Pick<ProfileShareData, "equipped">) {
  const {
    board: { Surface },
    stones: { Stone },
  } = resolveSkins(equipped);
  return (
    <>
      <Box box={tile(84, 936, 330, 330, 21)} color={palette.paper}>
        <BoxShadow dx={0} dy={26} blur={28} color="#2E1D144D" />
      </Box>
      <Group
        transform={[
          { translateX: 84 },
          { translateY: 936 },
          { scale: 330 / BOARD_VIEWBOX_SIZE },
        ]}
      >
        <Surface />
        <Line
          p1={POINT_COORDS.O2}
          p2={POINT_COORDS.I2}
          strokeWidth={3.8}
          strokeCap="round"
          color="#2A1A1280"
        />
        <Line
          p1={POINT_COORDS.O2}
          p2={POINT_COORDS.I2}
          strokeWidth={2.9}
          strokeCap="round"
          color="#F0C06A"
        />
        {(["A", "B"] as const).map((player) =>
          illustration[player].map((point) => (
            <Stone
              key={point}
              player={player}
              cx={POINT_COORDS[point].x}
              cy={POINT_COORDS[point].y}
              scale={1}
            />
          )),
        )}
      </Group>
    </>
  );
}

/** Skia children in image pixels; use inside a Canvas or offscreen recorder. */
export function ProfileShareCard({
  data,
  fonts,
}: {
  data: ProfileShareData;
  fonts: ShareFonts;
}) {
  const { username, title, level, rank, wins } = data;
  const handle = `@${username}`;
  const initial = username[0].toUpperCase();
  const link = `shaxda.app/u/${username}`;
  const titleText = title && progression.title[title];
  const titleFont = Skia.Font(fonts.bold, 44);
  const initialFont = Skia.Font(fonts.display, 101);
  const hero = tile(84, 256, 912, 332, 64);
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
      <Caption
        right={996}
        y={141}
        text={progression.share.player}
        face={fonts.label}
      />
      <Box box={hero} color={palette.honey}>
        <BoxShadow dx={0} dy={14} blur={14} spread={-18} color="#7A4E0873" />
      </Box>
      <RoundedRect rect={hero}>
        <LinearGradient
          start={vec(270, 100)}
          end={vec(810, 744)}
          colors={["#FEF6E2", "#F8E0A8"]}
        />
      </RoundedRect>
      <RoundedRect
        rect={hero}
        style="stroke"
        strokeWidth={1}
        color="#E9B8668C"
      />
      <Circle cx={250} cy={422} r={113} color={palette.honey} />
      <Circle cx={250} cy={422} r={110} color={palette.walnut} />
      <Text
        x={250 - initialFont.measureText(initial).width / 2}
        y={458}
        text={initial}
        font={initialFont}
        color={palette.maple}
      />
      <Text
        x={404}
        y={titleText ? 420 : 459}
        text={handle}
        font={fittedFont(fonts.display, 124, handle, 536)}
        color={palette.ink}
      />
      {titleText && (
        <>
          <RoundedRect
            x={404}
            y={460}
            width={titleFont.measureText(titleText).width + 24}
            height={65}
            r={32.5}
            color={palette.honey}
          />
          <Text
            x={416}
            y={508}
            text={titleText}
            font={titleFont}
            color={palette.ink}
          />
        </>
      )}
      <Stat
        x={84}
        label={progression.tabs.rank}
        value={level?.toString() ?? "—"}
        fonts={fonts}
      />
      <Stat
        x={84 + TILE_WIDTH + 28}
        label={progression.board.allTimeRank}
        value={rank === null ? "—" : `#${rank}`}
        fonts={fonts}
      />
      <Stat
        x={84 + 2 * (TILE_WIDTH + 28)}
        label={pages.history.row.outcome.win}
        value={String(wins)}
        fonts={fonts}
      />
      <BoardIllustration equipped={data.equipped} />
      <Text
        x={462}
        y={1104}
        text={progression.share.invite}
        font={Skia.Font(fonts.display, 84)}
        color={palette.ink}
      />
      <Text
        x={462}
        y={1170}
        text={link}
        font={fittedFont(fonts.bold, 38, link, 534)}
        color={palette.clay}
      />
    </>
  );
}

/** Returns the PNG bytes as base64 (without a data URI prefix). */
export async function renderProfileSharePng(profile: unknown): Promise<string> {
  const data = readProfileShareData(profile);
  const fonts = await loadShareFonts();
  const image = await drawAsImage(
    <ProfileShareCard data={data} fonts={fonts} />,
    SIZE,
  );
  if (!image) throw new Error("Could not snapshot the profile share card");
  try {
    const png = image.encodeToBase64(ImageFormat.PNG);
    if (!png) throw new Error("Could not encode the profile share PNG");
    return png;
  } finally {
    image.dispose();
  }
}
