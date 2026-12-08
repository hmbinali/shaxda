// Copy for the app's interactive tutorial (docs/mobile/learn-onboarding.md).
// Kept apart from `messages` so parallel copy work does not collide.
// TODO(translation-review): A native Somali speaker reviews every string in
// this file. Coach lines are spoken to a beginner: short, plain, one idea.
export const learnOnboarding = {
  offer: {
    title: "Ma ku cusub tahay Shaxda?",
    body: "Ku baro 7 tallaabo oo gaagaaban, kuna dhammee ciyaartaada koowaad.",
    start: "Bilow casharka",
    resume: "Sii wad casharka",
    skip: "Waan aqaan ciyaarta",
  },
  index: {
    intro:
      "Shaxda ku baro adigoo ciyaaraya. Tallaabo kasta adiga ayaa dhagaxa dhigaya ama dhaqaajinaya.",
    start: "Bilow casharka",
    resume: "Sii wad casharka",
    restart: "Ku celi casharka",
    pathHeading: "Casharka",
    done: "La dhammeeyey",
    moreHeading: "Xeerar dheeraad ah",
    moreIntro:
      "Xeerarkani waa dhif. Baro markaad hal ama laba ciyaar dhammayso.",
    drawTitle: "Barbaro",
    drawBody:
      "Ciyaartu waa barbaro haddii 80 wareeg ay dhammaadaan qabasho la'aan, ama haddii isla boos uu 3 jeer soo noqdo.",
  },
  ui: {
    next: "Xiga",
    skip: "Ka bood",
    // Asked before "Ka bood" leaves a step that is not finished. {step} is
    // the step's title, for example "Jare".
    skipStep: {
      title: "Ma ka boodaysaa tallaabadan?",
      body: "Tallaabada “{step}” lama dhammayn. Mar kale waad ku noqon kartaa.",
    },
    // The last step is the first game. Skipping it closes the guide.
    skipGame: {
      title: "Ma ka boodaysaa ciyaartaada koowaad?",
      body: "Tani waa tallaabada ugu dambaysa. Haddii aad ka booddo, casharku wuu xirmayaa. Mar kale waad ku noqon kartaa.",
    },
    // Said at the start of a step whose board differs from the one the
    // learner has just left.
    newPosition: "Kani waa loox cusub.",
    finish: "Dhammee",
    again: "Mar kale isku day",
    progress: "Tallaabo {current} ee {total}",
    waiting: "Kan kale ayaa ciyaaraya…",
    hint: "Tilmaan",
    you: "Adiga",
    opponent: "Kan kale",
    trainer: "Tababare",
    onBoard: "Looxa",
    inHand: "Gacanta",
    markedPoints: "Barta la calaamadeeyay: {points}.",
  },
  beats: {
    dhig: {
      title: "Dhig",
      first: "Taabo bar si aad dhagax u dhigto.",
      second: "Kan kale ayaa isna dhigay. Mid kale dhig.",
      nudge: "Taabo bar bannaan.",
      done: "Sidaas ayaa la isugu beddelaa ilaa looxu buuxsamo. Midkiiba wuxuu leeyahay 12 dhagax.",
    },
    jare: {
      title: "Jare",
      complete: "Saddex dhagax oo hal sadar ku toosan waa jare. Buuxi sadarka!",
      completeNudge: "Dhig barta dhalaalaysa si saddexdu u toosmaan.",
      block: "Jare! Hadda fiiri: kan kale laba ayuu isku xigsiiyay. Ka hortag!",
      blockNudge: "Dhig barta dhalaalaysa si uusan jare u samayn.",
      done: "Dhigistu waa sidaas: jare samee, kan kalena ka hortag.",
    },
    buuxa: {
      title: "Looxa buuxa",
      last: "Dhig dhagaxaaga ugu dambeeya.",
      lastNudge: "Taabo mid ka mid ah baraha bannaan.",
      remove:
        "Looxu waa buuxsamay! Hadda midkiiba hal dhagax ayuu ka saaraa kan kale. Ka saar mid.",
      removeNudge: "Taabo dhagax uu kan kale leeyahay.",
      done: "Adigaa hore wax u saaray, waayo jarihii ugu horreeyay adigaa sameeyay. Taasi waa horrayn. Hadda laba bar ayaa bannaan.",
    },
    dhaqaaq: {
      title: "Dhaqaaq",
      first: "Taabo dhagaxa dhalaalaya, kadibna mid ka mid ah dhibcaha.",
      firstNudge: "Marka hore taabo dhagaxa dhalaalaya.",
      second: "Hadda adigu dooro: dhaqaaji dhagax kasta, hal tallaabo.",
      secondNudge: "Taabo dhagaxaaga, kadibna bar bannaan oo ku xigta.",
      done: "Waa sax! Dhagaxu wuxuu u dhaqaaqaa barta ku xigta ee bannaan. Boodis ma jirto.",
    },
    qabasho: {
      title: "Qabasho",
      find: "Hal dhaqaaq ayaa jare kuu samaynaya. Raadi!",
      findNudge: "Dhaqaaji dhagaxa dhalaalaya si saddexdu u toosmaan.",
      capture: "Jare! Hadda ka qabso hal dhagax oo uu kan kale leeyahay.",
      captureNudge: "Taabo dhagax uu kan kale leeyahay.",
      done: "Dhagaxaasi ciyaarta wuu ka baxay. Jare kasta oo cusub waa hal qabasho.",
    },
    guul: {
      title: "Fur oo xir",
      open: "Jare taagan mar labaad waxba ma qabto. Fur: dhaqaaji dhagaxa dhalaalaya.",
      openNudge: "Taabo dhagaxa dhalaalaya, kadibna barta dhalaalaysa.",
      close: "Hadda xir: dhagaxa ku celi booskiisii.",
      closeNudge: "Dhagaxa ku celi barta dhalaalaysa.",
      capture: "Jare cusub! Mar kale qabso.",
      captureNudge: "Taabo dhagax uu kan kale leeyahay.",
      done: "Waad guuleysatay! Kan kale wuxuu ka haray wax ka yar 3 dhagax. Sidaas ayaa ciyaarta lagu badiyaa.",
    },
    ciyaar: {
      title: "Ciyaartaada koowaad",
    },
    irmaan: {
      title: "Irmaan",
      close:
        "Jarahaagu wuu furan yahay, laakiin kan kale ma geli karo barta bannaan. Taasi waa irmaan. Xir!",
      closeNudge: "Dhagaxa ku celi barta dhalaalaysa.",
      capture: "Jare cusub! Qabso.",
      captureNudge: "Taabo dhagax uu kan kale leeyahay.",
      done: "Irmaan waa jare aad furi karto oo aad xiri karto, kan kalena uusan joojin karin.",
    },
    xannibaad: {
      title: "Xannibaad",
      makeSpace:
        "Kan kale wuu xanniban yahay: dhaqaaq ma laha. Xannibaad guul ma aha. Meel u bannay!",
      makeSpaceNudge: "Dhaqaaji dhagax si kan kale meel uu u dhaqaaqo u helo.",
      done: "Ciyaartu way sii socotaa. Xannibaad keliya laguma guuleysto.",
    },
  },
  game: {
    place: "Dhig dhagax. Isku day inaad saddex isku toosiso.",
    move: "Dhaqaaji dhagax. Jare cusub wuxuu ku siinayaa qabasho.",
    remove: "Looxu waa buuxsamay. Ka saar hal dhagax oo uu kan kale leeyahay.",
    capture: "Jare! Ka qabso hal dhagax.",
    jareChance: "Jare ayaad samayn kartaa!",
    threat: "Digniin: kan kale jare ayuu ku dhow yahay. Ka hortag!",
    openClose: "Jarahaaga fur, kadibna xir si aad mar kale u qabsato.",
    makeSpace: "Kan kale wuu xanniban yahay. Meel u bannay.",
    blocked: "Waad xanniban tahay. Kan kale ayaa meel kuu bannaynaya.",
    opponentRemoved: "Kan kale hal dhagax ayuu kaa saaray.",
    opponentCaptured:
      "Kan kale jare ayuu sameeyay, dhagax ayuuna kaa qabsaday.",
    movementBegins: "Dhaqdhaqaaqii waa bilowday.",
    won: "Waad guuleysatay! Hadda waad taqaan Shaxda.",
    lost: "Markan waa lagaa badiyay. Waa caadi. Mar kale isku day!",
    draw: "Ciyaartu waa barbaro.",
    playComputer: "La ciyaar kombiyuutarka",
    moreRules: "Xeerar dheeraad ah",
  },
} as const;
