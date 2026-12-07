import type { ProgressionContent } from "./types";

// TODO(translation-review)
export const progressionSo = {
  tabs: { play: "Ciyaar", rank: "Darajo", me: "Adiga" },
  title: { bilow: "Bilow", tartame: "Tartame", xeeldheere: "Xeeldheere" },
  points: {
    label: "Dhibco",
    count: "{n} dhibco",
    ratedOnly: "Dhibco waxaa laga helaa ciyaaraha Tartanka oo keliya.",
  },
  level: {
    label: "Heerka {n}",
    progress: "{n} / {m} dhibco",
    remaining: "{n} dhibco ayaa u dhiman",
    next: "Heerka {n}: {board} iyo {stones}",
  },
  board: {
    filter: { day: "Maanta", week: "Todobaad", month: "Bil", all: "Guud" },
    heading: {
      day: "Dhibcaha maanta",
      week: "Dhibcaha todobaadkan",
      month: "Dhibcaha bishan",
    },
    yourPlace: "Kaalintaada",
    allTimeRank: "Kaalin guud",
    empty: "Weli cidna dhibco ma helin.",
  },
  picker: {
    title: "Loox iyo dhagax",
    boards: "Looxyada",
    stones: "Dhagxaanta",
    current: "Hadda",
    open: "Furan",
    locked: "Xiran",
    chosen: "La doortay",
    openCount: "{n} / 10 furan",
    offline: "Khadka ayaad ka maqan tahay.",
    unavailable: "Looxyada iyo dhagxaanta hadda lama xaqiijin karo.",
    signIn: "Gal koontada si aad u furto.",
  },
  boards: {
    asal: "Asal",
    alwaax: "Alwaax",
    bacaad: "Bacaad",
    sabuurad: "Sabuurad",
    dheri: "Dheri",
    dermo: "Dermo",
    badweyn: "Badweyn",
    marmar: "Marmar",
    habeen: "Habeen",
    dahab: "Dahab",
  },
  stones: {
    qori: "Qori",
    quruurux: "Quruurux",
    dhoobo: "Dhoobo",
    aleel: "Aleel",
    kuul: "Kuul",
    foox: "Foox",
    quraarad: "Quraarad",
    luul: "Luul",
    xiddig: "Xiddig",
    dahab: "Dahab",
  },
  share: {
    invite: "Ila ciyaar",
    win: "Guul!",
    player: "Ciyaaryahan Shaxda",
    failed: "Sawirka lama wadaagi karo.", // TODO(translation-review)
  },
  result: { opponentLeft: "{name} waxaa u haray {n} dhagax" },
  menu: { title: "Ciyaarta", sound: "Cod", vibration: "Gariir" },
} as const satisfies ProgressionContent;
