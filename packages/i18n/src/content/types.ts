export type ContentCalloutVariant = "xeer" | "digniin" | "talo";

export interface ContentCallout {
  variant: ContentCalloutVariant;
  body: string;
}

// G1 §3.2 catalog ids, in level order.
type BoardId =
  | "asal"
  | "alwaax"
  | "bacaad"
  | "sabuurad"
  | "dheri"
  | "dermo"
  | "badweyn"
  | "marmar"
  | "habeen"
  | "dahab";

type StoneId =
  | "qori"
  | "quruurux"
  | "dhoobo"
  | "aleel"
  | "kuul"
  | "foox"
  | "quraarad"
  | "luul"
  | "xiddig"
  | "dahab";

export interface ProgressionContent {
  tabs: Record<"play" | "rank" | "me", string>;
  title: Record<"bilow" | "tartame" | "xeeldheere", string>;
  points: Record<"label" | "count" | "ratedOnly", string>;
  level: Record<"label" | "progress" | "remaining" | "next", string>;
  board: {
    filter: Record<"day" | "week" | "month" | "all", string>;
    heading: Record<"day" | "week" | "month", string>;
    yourPlace: string;
    allTimeRank: string;
    empty: string;
  };
  picker: Record<
    | "title"
    | "boards"
    | "stones"
    | "current"
    | "open"
    | "locked"
    | "chosen"
    | "openCount"
    | "offline"
    | "unavailable"
    | "signIn",
    string
  >;
  boards: Record<BoardId, string>;
  stones: Record<StoneId, string>;
  share: Record<"invite" | "win" | "player" | "failed", string>; // TODO(translation-review)
  result: { opponentLeft: string };
  menu: Record<"title" | "sound" | "vibration", string>;
}
