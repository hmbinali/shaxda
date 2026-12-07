import { siteContent } from "@shaxda/i18n";
import {
  Box,
  BoxShadow,
  Glyphs,
  LinearGradient,
  RoundedRect,
  Skia,
  Text,
  vec,
  type SkTypeface,
} from "@shopify/react-native-skia";
import { palette } from "@/theme/colors";
import { readProfileShareData, type ProfileShareData } from "./profileShare";
import {
  BoardIllustration,
  ShareCardHeader,
  ShareInitial,
  fittedFont,
  renderSharePng,
  shareLink,
  tile,
} from "./shareCard";
import type { ShareFonts } from "./shareFonts";

const { progression, pages } = siteContent.so;
const TILE_WIDTH = (912 - 2 * 28) / 3;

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
  const link = shareLink(username);
  const titleText = title && progression.title[title];
  const titleFont = Skia.Font(fonts.bold, 44);
  const hero = tile(84, 256, 912, 332, 64);
  return (
    <>
      <ShareCardHeader fonts={fonts} />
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
      <ShareInitial
        username={username}
        face={fonts.display}
        cx={250}
        cy={422}
        radius={110}
        fontSize={101}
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
      <Box box={tile(84, 936, 330, 330, 21)} color={palette.paper}>
        <BoxShadow dx={0} dy={26} blur={28} color="#2E1D144D" />
      </Box>
      <BoardIllustration
        equipped={data.equipped}
        pieces={illustration}
        jareLines={[["O2", "M2", "I2"]]}
        x={84}
        y={936}
        size={330}
      />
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
  return renderSharePng((fonts) => (
    <ProfileShareCard data={data} fonts={fonts} />
  ));
}
