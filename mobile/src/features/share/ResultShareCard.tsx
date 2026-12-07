import { messages, siteContent } from "@shaxda/i18n";
import {
  Box,
  BoxShadow,
  RoundedRect,
  Skia,
  Text,
} from "@shopify/react-native-skia";
import { palette } from "@/theme/colors";
import {
  readResultShareData,
  type ResultShareData,
  type ResultShareInput,
} from "./resultShare";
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

const RIGHT = 996; // 84 px inset on the 1080 px artboard.
const { progression, pages } = siteContent.so;

/** Skia drawing in image pixels, usable in a Canvas or an offscreen snapshot. */
export function ResultShareCard({
  data,
  fonts,
}: {
  data: ResultShareData;
  fonts: ShareFonts;
}) {
  const { outcome, username, rated } = data;
  const mode =
    rated === null
      ? null
      : messages.so.ratedPlay.mode[rated ? "rated" : "friendly"];
  const labelFont = Skia.Font(fonts.bold, 34);
  const modeWidth = mode ? labelFont.measureText(mode).width + 24 : 0;

  const headline =
    outcome === "win"
      ? progression.share.win
      : pages.match.playerResult[outcome];
  const invite = progression.share.invite;
  const inviteFont = Skia.Font(fonts.display, 56);
  const inviteWidth = inviteFont.measureText(invite).width;
  const link = shareLink(username);
  // Keep the artboard's two columns for short links. A long handle gets the
  // full identity row, with the invitation and link together underneath.
  const wideFooter = labelFont.measureText(link).width > 410;
  const linkFont = wideFooter
    ? fittedFont(fonts.bold, 34, link, RIGHT - 84 - inviteWidth - 40)
    : labelFont;
  const linkWidth = linkFont.measureText(link).width;
  const textX = username === null ? 84 : 266;
  const textWidth =
    RIGHT - textX - (wideFooter ? 0 : Math.max(linkWidth, inviteWidth) + 40);
  const identityOffsetY = wideFooter ? -84 : 0;
  const handle = username === null ? null : `@${username}`;
  return (
    <>
      <ShareCardHeader fonts={fonts} />
      {mode && (
        <>
          <RoundedRect
            x={RIGHT - modeWidth}
            y={104}
            width={modeWidth}
            height={52}
            r={26}
            color="#F9E3DB"
          />
          <Text
            x={RIGHT - modeWidth + 12}
            y={142}
            text={mode}
            font={labelFont}
            color={palette.clay}
          />
        </>
      )}
      <Box box={tile(220, 324, 640, 640, 60)} color={palette.paper}>
        <BoxShadow dx={0} dy={34} blur={36} color="#2E1D144D" />
      </Box>
      <BoardIllustration
        x={220}
        y={324}
        size={640}
        equipped={data.equipped}
        pieces={data.pieces}
        jareLines={data.jareLines}
        perspective={data.seat}
      />
      {username !== null && (
        <ShareInitial
          username={username}
          face={fonts.display}
          cx={159}
          cy={1189 + identityOffsetY}
          radius={75}
          fontSize={69}
        />
      )}
      <Text
        x={textX}
        y={(handle ? 1188 : 1221) + identityOffsetY}
        text={headline}
        font={fittedFont(fonts.display, 92, headline, textWidth)}
        color={palette.ink}
      />
      {handle && (
        <Text
          x={textX}
          y={1256 + identityOffsetY}
          text={handle}
          font={fittedFont(fonts.bold, 40, handle, textWidth)}
          color={palette.ink}
        />
      )}
      <Text
        x={wideFooter ? 84 : RIGHT - inviteWidth}
        y={wideFooter ? 1256 : 1185}
        text={invite}
        font={inviteFont}
        color={palette.ink}
      />
      <Text
        x={RIGHT - linkWidth}
        y={wideFooter ? 1256 : 1236}
        text={link}
        font={linkFont}
        color={palette.clay}
      />
    </>
  );
}

/** Returns a 1080 × 1350 PNG as base64, without a data URI prefix. */
export async function renderResultSharePng(
  input: ResultShareInput,
): Promise<string> {
  const data = readResultShareData(input);
  return renderSharePng((fonts) => (
    <ResultShareCard data={data} fonts={fonts} />
  ));
}
