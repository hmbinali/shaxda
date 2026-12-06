import { messages, siteContent } from "./index";

const { pages, rating, progression } = siteContent.so;
const { history, match } = pages;

export const matchReplay = {
  // TODO(translation-review)
  title: "Dib u daawo",
  // TODO(translation-review)
  regionLabel: "Dib u daawashada ciyaarta",
  // TODO(translation-review)
  loading: "Dib u daawashada waa la diyaarinayaa…",
  // TODO(translation-review)
  unavailable: "Dib u daawashada ciyaartan lama heli karo.",
  controls: {
    play: progression.tabs.play,
    // TODO(translation-review)
    pause: "Hakad",
    // TODO(translation-review)
    previous: "Tallaabadii hore",
    // TODO(translation-review)
    next: "Tallaabada xigta",
    // TODO(translation-review)
    start: "Bilowga",
    // TODO(translation-review)
    end: "Dhammaadka",
    // TODO(translation-review)
    speed: "Xawaare",
  },
  // TODO(translation-review)
  counter: "Tallaabo {position} ee {total}",
  // TODO(translation-review)
  startPosition: "Ciyaartu weli ma bilaabmin.",
  // TODO(translation-review)
  sharePosition: "La wadaag tallaabadan",
  firstAdvantage: {
    // TODO(translation-review)
    placementJare:
      "{name} ayaa helay horraynta: jare ayuu sameeyay xilligii dhigista.",
    // TODO(translation-review)
    noJareFallback:
      "Jare lama samayn xilligii dhigista; {name} ayaa helay horraynta.",
  },
  // TODO(translation-review)
  phaseEntered: "Waji cusub: {phase}.",
  // TODO(translation-review)
  keyboardHelp: "Falaarta bidix iyo midig ku soco tallaabo tallaabo.",
} as const;

export const matchStats = {
  // TODO(translation-review)
  heading: "Tirakoobka ciyaarta",
  captures: match.details.captures,
  // TODO(translation-review)
  jare: "Jare",
  repeatedJare: messages.so.boardGallery.fixtureLabels.repeatedJare,
  // TODO(translation-review)
  movementTurns: "Dhaqaaqyo",
  // TODO(translation-review)
  comebackBadge: "Soo kabasho",
  // TODO(translation-review)
  comebackHelp:
    "Guuleystuhu wuxuu ka dambeeyay ugu yaraan laba qabasho kadib markii dhaqdhaqaaqu bilaabmay.",
  // TODO(translation-review)
  unavailable: "Tirakoobka ciyaartan lama heli karo hadda.",
} as const;

export const leaderboard = {
  // TODO(translation-review)
  title: "Miiska darajada",
  // TODO(translation-review)
  description:
    "Ciyaartoyda Shaxda oo lagu kala horreysiiyay darajada ciyaaraha tartanka.",
  // TODO(translation-review)
  intro:
    "Darajada ayaa kala horreysiisa ciyaartoyda. Waxaa ku jira ciyaaryahan kasta oo ciyaaray ugu yaraan 10 ciyaarood oo tartan ah, darajadiisuna xasishay, kuna ciyaaray ciyaar tartan ah 90-kii maalmood ee la soo dhaafay.",
  // TODO(translation-review)
  rulesLink: "Sida ciyaaraha tartanku u xisaabmaan",
  // TODO(translation-review)
  updatedAt: "La cusboonaysiiyay {time} (UTC)",
  // TODO(translation-review)
  maintenance:
    "Darajooyinka waa la cusboonaysiinayaa. Waxaad aragtaa xaaladdii ugu dambaysay.",
  columns: {
    // TODO(translation-review)
    rank: "Kaalin",
    // TODO(translation-review)
    player: "Ciyaaryahan",
    rating: rating.label,
    // TODO(translation-review)
    games: "Ciyaaro tartan",
    wins: history.row.outcome.win,
    losses: history.row.outcome.loss,
    draws: history.row.outcome.draw,
    streak: history.summary.streak,
  },
  streak: history.streak,
  // TODO(translation-review)
  next: "Ciyaartoyda xigta",
  backToTop: history.first,
  // TODO(translation-review)
  endOfList: "Ciyaartoy kale ma jiraan.",
  // TODO(translation-review)
  invalidPage: "Boggan miiska darajada lama helin.",
  empty: {
    // TODO(translation-review)
    title: "Weli cidna kuma jirto miiska darajada",
    // TODO(translation-review)
    body: "Ciyaaryahanka ugu horreeya ee buuxiya shuruudaha kor ku xusan ayaa halkan ka soo muuqan doona.",
  },
  me: {
    title: progression.board.yourPlace,
    // TODO(translation-review)
    rank: "Kaalinta {rank}aad",
    // TODO(translation-review)
    around: "Kuwa kuu dhow",
    // TODO(translation-review)
    jump: "U gudub safkaaga",
    // TODO(translation-review)
    signedOut: "Gal si aad u aragto kaalintaada.",
    // TODO(translation-review)
    incomplete: "Dhammee isdiiwaangelinta si aad kaalin u hesho.",
    // TODO(translation-review)
    unranked: "Weli kuma jirtid miiska darajada.",
    // TODO(translation-review)
    notRated: "Weli ciyaar tartan ah laguuma xisaabin.",
    provisionalLabel: rating.provisional,
    reasons: {
      // TODO(translation-review)
      tooFewGames:
        "Waxaad u baahan tahay {remaining} ciyaarood oo tartan ah oo kale; 10 ayaa loo baahan yahay.",
      // TODO(translation-review)
      provisional:
        "Darajadaadu weli ma xasilin; ciyaaro tartan ah oo kale ayaa xasiliya.",
      // TODO(translation-review)
      inactive:
        "90-kii maalmood ee la soo dhaafay kuma aadan ciyaarin ciyaar tartan ah.",
      // TODO(translation-review)
      excluded: "Hadda laguma soo bandhigayo miiska darajada.",
    },
    // TODO(translation-review)
    loading: "Kaalintaada waa la raadinayaa…",
    // TODO(translation-review)
    error: "Kaalintaada lama soo saari karo hadda.",
    retry: messages.so.onlineGame.identity.retry,
  },
  active: {
    // TODO(translation-review)
    title: "Ugu firfircoon 7-dii maalmood ee la soo dhaafay",
    // TODO(translation-review)
    note: "Tani ma aha kaalin: waxay tirinaysaa ciyaaraha tartanka ee la xisaabiyay.",
    // TODO(translation-review)
    games: "{n} ciyaarood oo tartan ah",
  },
  // TODO(translation-review)
  form: { label: "Shanta ciyaarood ee tartanka ah ee ugu dambeysay" },
} as const;

export const profile = {
  overview: {
    // TODO(translation-review)
    title: "Diiwaanka tartanka",
    // TODO(translation-review)
    explainer:
      "Tirooyinkan waxay ka yimaadaan ciyaaraha tartanka ee la xisaabiyay oo keliya.",
    rating: rating.label,
    provisional: rating.provisional,
    // TODO(translation-review)
    peak: "Darajada ugu sarreysay",
    games: leaderboard.columns.games,
    // TODO(translation-review)
    bestStreak: "Guulaha ugu badan ee isku xigxiga",
    rank: leaderboard.columns.rank,
    // TODO(translation-review)
    notRanked: "Weli kaalin ma laha",
    // TODO(translation-review)
    rankRule:
      "Kaalin waxaa hela ciyaaryahan leh 10 ciyaarood oo tartan ah, darajo degan, iyo ciyaar 90-kii maalmood ee u dambeeyay.",
    notRated: rating.unrated,
    // TODO(translation-review)
    notRatedBody:
      "Tirooyinku waxay soo baxaan marka ciyaar tartan ah la xisaabiyo.",
    ratingsUpdating: rating.updating,
  },
  matches: {
    // TODO(translation-review)
    title: "Ciyaaraha tartanka ee u dambeeyay",
    // TODO(translation-review)
    empty: "Weli ciyaar tartan ah ma jirto.",
    // TODO(translation-review)
    history: "Eeg dhammaan ciyaarahayga",
    rating: {
      // TODO(translation-review)
      up: "Darajadu waxay kor u kacday {n}",
      // TODO(translation-review)
      down: "Darajadu waxay hoos u dhacday {n}",
      // TODO(translation-review)
      same: "Darajadu isma beddelin",
    },
  },
  stats: {
    // TODO(translation-review)
    title: "Tirakoobka Shaxda",
    // TODO(translation-review)
    incomplete: "Tirakoobku weli ma dhammaystirna ({n} ciyaarood).",
    // TODO(translation-review)
    captures: "Dhagxaan la qabtay",
    // TODO(translation-review)
    capturesPerGame: "Qabasho ciyaartiiba",
    jare: matchStats.jare,
    // TODO(translation-review)
    repeatedJare: "Jare soo noqnoqday",
    // TODO(translation-review)
    averageDuration: "Celceliska muddada ciyaarta",
    // TODO(translation-review)
    durationNote: "Laga bilaabo tallaabadii koowaad ilaa dhammaadka.",
    // TODO(translation-review)
    fastestWin: "Guusha ugu dhakhsaha badan",
    // TODO(translation-review)
    noBoardWin: "Weli ma jirto",
    wins: {
      // TODO(translation-review)
      starter: "Guulo isagoo bilaabay",
      // TODO(translation-review)
      second: "Guulo isagoon bilaabin",
      // TODO(translation-review)
      comeback: "Guulo dib u soo kabasho ah",
      // TODO(translation-review)
      withAdvantage: "Guulo horrayn leh",
      // TODO(translation-review)
      withoutAdvantage: "Guulo horrayn la'aan",
      // TODO(translation-review)
      advantageUndecided: "Guulo horrayn aan la go'aamin",
    },
    // TODO(translation-review)
    draws: {
      drawTermination: "Ku celcelin ama 80 wareeg oo qabasho la'aan ah",
    },
  },
  challenge: {
    // TODO(translation-review)
    action: "Ku casuun ciyaar",
    // TODO(translation-review)
    hint: "Qol casuumaad ah samee, kadibna xiriiriyaha u dir.",
  },
  headToHead: {
    // TODO(translation-review)
    title: "Adiga iyo @{username}",
    // TODO(translation-review)
    privacy:
      "Adiga keliya ayaa arka. Waxaa ku jira dhammaan ciyaarihii la kaydiyay ee aad wada ciyaarteen, kuwa saaxiibtinimo ah oo ay ku jiraan.",
    rated: history.filters.rated,
    friendly: history.filters.friendly,
    // TODO(translation-review)
    games: "{n} ciyaarood",
    // TODO(translation-review)
    viewerWins: "Guulahaaga",
    // TODO(translation-review)
    targetWins: "Guulaha @{username}",
    draws: history.row.outcome.draw,
    // TODO(translation-review)
    empty: "Weli ma aydaan wada ciyaarin.",
    // TODO(translation-review)
    unavailable: "Isbarbardhigga hadda lama heli karo.",
    // TODO(translation-review)
    lastMeeting: "Ciyaartii u dambaysay: {date}",
    viewMatch: history.row.view,
    lastResult: {
      // TODO(translation-review)
      win: "Waad guuleysatay",
      // TODO(translation-review)
      loss: "Waad khasaartay",
      draw: history.row.outcome.draw,
    },
    rating: {
      // TODO(translation-review)
      above: "Darajadaadu waa {n} dhibcood ka sarraysaa",
      // TODO(translation-review)
      below: "Darajadaadu waa {n} dhibcood ka hoosaysaa",
      // TODO(translation-review)
      equal: "Darajadiinnu waa isku mid",
      // TODO(translation-review)
      unavailable:
        "Farqiga darajada wuxuu soo muuqan doonaa marka labadiinnuba darajo yeeshaan.",
    },
  },
  ratingHistory: {
    // TODO(translation-review)
    title: "Taariikhda darajada",
    windowLabel: history.row.duration,
    window: {
      7: siteContent.so.adminStats.days["7d"],
      30: siteContent.so.adminStats.days["30d"],
      // TODO(translation-review)
      90: "90 maalmood",
    },
    // TODO(translation-review)
    summary: "{games} ciyaarood oo tartan ah: {from} ilaa {to} ({change})",
    // TODO(translation-review)
    highLow: "Muddadan: ugu sarreysay {high}, ugu hooseysay {low}",
    // TODO(translation-review)
    peakCaption: "Darajada ugu sarreysay abid: {rating} ({date})",
    // TODO(translation-review)
    firstGame: "Ciyaartii tartanka ee ugu horraysay",
    // TODO(translation-review)
    empty: "Muddadan ma jirto ciyaar tartan ah oo darajo lagu xisaabiyay.",
    // TODO(translation-review)
    listTitle: "Ciyaaraha jaantuska ku jira",
    // TODO(translation-review)
    listPartial: "{shown} ka mid ah {games} ciyaarood",
    columns: {
      // TODO(translation-review)
      date: "Taariikh",
      result: history.row.result,
      rating: rating.label,
      // TODO(translation-review)
      change: "Isbeddel",
    },
    // TODO(translation-review)
    unavailable: "Taariikhda darajada hadda lama heli karo.",
  },
} as const;
