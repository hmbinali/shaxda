import {
  MATCH_ID_LENGTH,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
} from "@shaxda/shared";

function isCode(value: string, length: number): boolean {
  return (
    value.length === length &&
    [...value].every((char) => ROOM_CODE_ALPHABET.includes(char))
  );
}

export function isMatchId(value: unknown): boolean {
  return typeof value === "string" && isCode(value, MATCH_ID_LENGTH);
}

export function isRoomCode(value: unknown): boolean {
  return (
    typeof value === "string" &&
    isCode(value.trim().toUpperCase(), ROOM_CODE_LENGTH)
  );
}
