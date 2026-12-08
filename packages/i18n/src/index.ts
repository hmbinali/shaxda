import { learnContentSo } from "./content/learn.so";
import { progressionSo } from "./content/progression.so";
import { ratedPlaySo } from "./content/rated-play.so";
import { legalContentSo } from "./content/legal.so";

export * from "./content/learn.so";
export * from "./content/legal.so";
export * from "./content/types";
export * from "./dates";
export * from "./app-legal";

export const defaultLocale = "so";
export const locales = ["so"] as const;

const publicDescription =
  "Shaxda waa ciyaar Soomaali ah oo lagu barto xeerarka, lagu ciyaaro hal qalab, laguna diyaariyay ciyaar marti ah.";

export const messages = {
  so: {
    appName: "Shaxda",
    ratedPlay: ratedPlaySo,
    foundationLabel: "Qandaraasyada F1",
    foundationSummary:
      "Qaab-dhismeedka shaxda, xeerarka, iyo ciyaarta martida ayaa diyaar u ah marxaladaha xiga.",
    boardGallery: {
      title: "Looxa shaxda",
      intro:
        "Muuqaalka looxa ayaa laga dhisay xaaladaha tijaabada ee la wadaago.",
      fixtureLabels: {
        emptyBoard: "Loox madhan",
        midPlacement: "Dhigista hore",
        placementJare: "Jare xilligii dhigista",
        initialRemoval: "Ka saarista bilowga",
        movement: "Dhaqdhaqaaq",
        capturePending: "Qabasho jare kadib",
        repeatedJare: "Jare soo noqnoqda",
        blockedPlayer: "Ciyaaryahan xanniban",
        blockedSpaceMade: "Bannayn xannibaad",
        drawByEightyTurns: "Barbaro 80 tallaabo",
        drawByRepetition: "Barbaro soo noqnoqosho",
        forcedJareSpaceMaking: "Bannayn jare qasab ah",
        win: "Guul",
        draw: "Barbaro",
      },
      fixtureDescriptions: {
        emptyBoard: "Dhammaan godadku way bannaan yihiin.",
        midPlacement: "Ciyaartoydu waxay bilaabeen inay dhagax dhigaan.",
        placementJare: "Saddex dhagax ayaa sameeyay jare xilligii dhigista.",
        initialRemoval: "Loox buuxa ka hor inta aan la saarin dhagaxda.",
        movement: "Labada dhinac waxay galeen wejiga dhaqdhaqaaqa.",
        capturePending: "Jare cusub ayaa keenay in dhagax la qabto.",
        repeatedJare: "Xaalad muujinaysa jare soo noqnoqda.",
        blockedPlayer: "Dhinac ayaa ku dhow in la xannibo.",
        blockedSpaceMade: "Dhaqdhaqaaq ayaa meel u furay dhinac xanniban.",
        drawByEightyTurns:
          "Ciyaartu waxay ku dhammaatay barbaro 80 tallaabo qabasho la'aan kadib.",
        drawByRepetition:
          "Ciyaartu waxay ku dhammaatay barbaro soo noqnoqosho kadib.",
        forcedJareSpaceMaking:
          "Meel bannaynta keliya waxay samayn lahayd jare, markaas ciyaartu waa barbaro.",
        win: "Ciyaartu waxay ku dhammaatay guul.",
        draw: "Ciyaartu waxay ku dhammaatay barbaro.",
      },
      selectedPoint: "Bar la doortay",
      legalHint: "Meel sharci ah",
      captureTarget: "Dhagax la qaban karo",
      // TODO(translation-review): A native/fluent Somali reviewer must verify
      // these board-navigation labels and instructions before release.
      removalTarget: "Dhagax bilow ah oo la saari karo",
      movablePiece: "Dhagax dhaqaaqi kara",
      keyboardHelp:
        "Isticmaal fallaadhaha si aad looxa ugu dhex socoto, Enter ama Space si aad u ciyaarto, Escape si aad doorashada uga baxdo.",
      playerPiece: {
        A: "Dhagaxa ciyaaryahan A",
        B: "Dhagaxa ciyaaryahan B",
      },
      emptyPoint: "Bar bannaan",
    },
    localGame: {
      title: "Ciyaar qalabkan",
      description: "Ciyaar shax laba qof ah oo hal qalab lagu wada ciyaaro.",
      heading: "Ciyaar qalabkan",
      phaseLabel: "Wejiga",
      turnLabel: "Wareegga",
      actingLabel: "Ciyaaraya",
      firstAdvantageLabel: "Horrayn",
      piecesLabel: "Dhagax",
      inHandLabel: "Gacanta",
      onBoardLabel: "Looxa",
      capturedLabel: "Qabtay",
      turnsSinceCaptureLabel: "Dhaqaaqyo qabasho la'aan",
      blockedPrompt:
        "Ciyaaryahanka wareegga leh wuu xanniban yahay; ciyaaryahanka kale ha baneeyo meel sharci ah.",
      playerNames: {
        A: "Ciyaaryahan A",
        B: "Ciyaaryahan B",
      },
      phases: {
        placement: "Dhigis",
        initialRemoval: "Ka saarista bilowga",
        movement: "Dhaqdhaqaaq",
        capture: "Qabasho",
        gameOver: "Dhammaad",
      },
      controls: {
        newGame: "Ciyaar cusub",
        resign: "Is dhiib",
        exit: "Ka bax",
        exitGame: "Ka bax ciyaarta",
        leaveRoom: "Ka bax qolka",
        soundOn: "Codka shid",
        soundOff: "Codka dami",
        soundShort: "Cod",
      },
      tabletop: {
        states: {
          acting: "Wareeggaaga",
          opponentActing: "Wareegga ciyaaryahanka kale",
          spaceMaking: "Meel bannay",
          blocked: "Waa xanniban yahay",
          winner: "Guuleystay",
          loser: "Ciyaartu way dhammaatay",
          waiting: "Sug",
        },
        instructions: {
          place: "Dhagax dhig",
          remove: "Dhagax ka saar",
          move: "Dhagax dhaqaaji",
          capture: "Dhagax qabso",
          makeSpace: "Meel u bannay ciyaaryahanka xanniban",
        },
        reserve: "Dhagaxa gacanta",
        drawApproaching: "Barbaro ayaa soo dhow",
        turnsRemaining: "dhaqaaq ayaa haray",
        details: "Faahfaahinta ciyaarta",
        cancel: "Jooji",
        confirm: "Xaqiiji",
      },
      prompts: {
        newGame: "Ciyaar cusub ma bilaabaysaa?",
        resign: "Ma hubtaa inaad is dhiibayso?",
        leave: "Ma hubtaa inaad ciyaarta ka baxayso?",
        home: "Ma hubtaa inaad ciyaarta ka baxayso oo aad hoyga aadayso?",
      },
      invalid: {
        gameOver: "Ciyaartu way dhammaatay.",
        illegalPoint: "Bartaas hadda lama ciyaari karo.",
        selectMovablePiece: "Dooro dhagax dhaqaaqi kara.",
        illegalMove: "Dhaqaaqaas sharci ma aha.",
        actionRejected: "Tallaabada lama aqbalin.",
      },
      result: {
        winnerLabel: "Guuleystay",
        drawLabel: "Barbaro",
        reasons: {
          opponentBelowThree:
            "Qofka ka soo horjeeda wuxuu ka haray wax ka yar saddex dhagax.",
          opponentCapturedAll:
            "Dhammaan dhagaxa qofka ka soo horjeeda waa la qabtay.",
          resignation: "Ciyaaryahan ayaa is dhiibay.",
          drawTermination: "Ciyaartu waxay ku dhammaatay barbaro.",
          bothBlocked: "Labada ciyaaryahanba way xanniban yihiin.",
          forcedJareSpaceMaking:
            "Bannaynta keliya waxay samayn lahayd jare qasab ah.",
        },
      },
      // TODO(translation-review): A native/fluent Somali reviewer must verify
      // these composable screen-reader announcement fragments before release.
      announce: {
        placed: "wuxuu dhagax dhigay barta",
        moved: "wuxuu dhagax ka dhaqaajiyay barta",
        movedTo: "una dhaqaajiyay barta",
        jareFormed: "wuxuuna sameeyay jare",
        captured: "wuxuu qabtay dhagaxa yaal barta",
        removedInitial: "wuxuu saaray dhagaxa bilowga ee barta",
        turnPrefix: "Wareegga",
        phasePrefix: "Wejiga",
        spaceMaking: "Meel ayaa loo bannaynayaa ciyaaryahanka xanniban.",
        winner: "Guuleystay",
        draw: "Ciyaartu waa barbaro.",
        resigned: "wuu is dhiibay",
        stateSynced: "Xaaladda ciyaarta waa la waafajiyay.",
      },
    },
    // TODO(translation-review): Review the replay controls and announcements.
    matchReplay: {
      title: "Dib u daawo",
      regionLabel: "Dib u daawashada ciyaarta",
      loading: "Dib u daawashada waa la diyaarinayaa…",
      unavailable: "Dib u daawashada ciyaartan lama heli karo.",
      controls: {
        play: "Ciyaar",
        pause: "Hakad",
        previous: "Tallaabadii hore",
        next: "Tallaabada xigta",
        start: "Bilowga",
        end: "Dhammaadka",
        speed: "Xawaare",
      },
      counter: "Tallaabo {position} ee {total}",
      startPosition: "Ciyaartu weli ma bilaabmin.",
      sharePosition: "La wadaag tallaabadan",
      firstAdvantage: {
        placementJare:
          "{name} ayaa helay horraynta: jare ayuu sameeyay xilligii dhigista.",
        noJareFallback:
          "Jare lama samayn xilligii dhigista; {name} ayaa helay horraynta.",
      },
      phaseEntered: "Waji cusub: {phase}.",
      keyboardHelp: "Falaarta bidix iyo midig ku soco tallaabo tallaabo.",
    },
    onlineGame: {
      title: "Ciyaar marti ah",
      description: "Samee qol shax ah ama ku biir xiriiriye marti ah.",
      heading: "Ciyaar marti ah",
      nameLabel: "Magaca martida",
      roomCodeLabel: "Koodhka qolka",
      shareLabel: "Xiriiriyaha qolka",
      createRoom: "Samee qol",
      joinRoom: "Ku biir",
      copyLink: "Koobi garee",
      copied: "Waa la koobiyeeyay",
      leave: "Ka bax",
      newRoom: "Qol cusub",
      waiting: "Sug ciyaaryahanka kale.",
      claimWin: "Qaado guusha",
      youLabel: "Adiga",
      opponentLabel: "Ka soo horjeeda",
      emptySlot: "Weli lama gelin",
      connectionLabel: "Xiriirka",
      statusLabel: "Xaaladda",
      roomLabel: "Qolka",
      identity: {
        signIn: "Gal koontada si aad ugu ciyaarto magacaaga dadweynaha.",
        signInAction: "Gal koontada",
        incomplete:
          "Diiwaangelinta lama dhammaystirin. Waad sii ciyaari kartaa marti ahaan.",
        completePrefix: "Waxaad u ciyaaraysaa",
        completeRegistration: "Dhammaystir diiwaangelinta",
        unavailable:
          "Xaaladda koontada lama xaqiijin karo hadda. Dib u tijaabi ama si cad marti ahaan u sii wad.",
        retry: "Dib u tijaabi",
        continueAsGuest: "Ku sii wad marti ahaan",
        pendingDeletion:
          "Akoonkaagu wuxuu sugayaa tirtirid. Marti ahaan waad ciyaari kartaa.",
      },
      connection: {
        idle: "Aan bilaaban",
        connecting: "Wuu xirmayaa",
        reconnecting: "Dib ayuu u xirmayaa",
        connected: "Wuu xiran yahay",
        closed: "Wuu go'ay",
        replaced: "Meel kale ayaa laga furay",
        error: "Khalad xiriir",
      },
      notices: {
        reconnecting: "Xiriirkii wuu go'ay; dib ayaa loo xirmayaa.",
        opponentDisconnected:
          "Ciyaaryahanka kale xiriirkii wuu go'ay. Sug inuu soo noqdo.",
        idleNudge: "Wareeggaaga waa la sugayaa.",
        claimAvailable:
          "Ciyaaryahanka kale ma joogo; guusha waad qaadan kartaa.",
      },
      // TODO(translation-review): A native/fluent Somali reviewer must verify
      // this rematch negotiation copy before release.
      rematch: {
        request: "Dib u ciyaar",
        accept: "Aqbal dib-u-ciyaarka",
        decline: "Diid",
        notices: {
          requested:
            "Codsigii dib-u-ciyaar waa la diray; sug ciyaaryahanka kale.",
          opponentRequested:
            "Ciyaaryahanka kale wuxuu codsaday inaad dib u ciyaartaan.",
          declinedByMe: "Waad diiday dib-u-ciyaarka.",
          declinedByOpponent: "Ciyaaryahanka kale wuu diiday dib-u-ciyaarka.",
          starting: "Ciyaar cusub ayaa bilaabanaysa...",
        },
      },
      result: {
        // TODO(translation-review): Review the saved-game overlay copy.
        saving: "Ciyaarta waa la kaydinayaa…",
        notSaved: "Ciyaartan weli lama kaydin.",
        viewMatch: "Eeg ciyaarta",
        reasons: {
          opponentAbandoned: {
            winner: "Ciyaaryahanka kale wuu baxay; waad guuleysatay.",
            loser: "Xiriirkaaga wuu go'ay; ciyaaryahanka kale ayaa guuleystay.",
          },
          opponentIdleTimeout: {
            winner: "Ciyaaryahanka kale wuu hakaday; waad guuleysatay.",
            loser: "Waad hakaday; ciyaaryahanka kale ayaa guuleystay.",
          },
        },
      },
      invalid: {
        // TODO(translation-review): Confirm this turn-feedback wording before release.
        notYourTurn: "Wareeggaaga ma aha.",
        gameOver: "Ciyaartu way dhammaatay.",
        illegalPoint: "Bartaas hadda lama ciyaari karo.",
        selectMovablePiece: "Dooro dhagax dhaqaaqi kara.",
        illegalMove: "Dhaqaaqaas sharci ma aha.",
        actionRejected: "Tallaabada lama aqbalin.",
      },
      errors: {
        // TODO(translation-review): Confirm this guest-name validation copy before release.
        nameRequired: "Fadlan geli magaca martida.",
        invalidMessage: "Fariinta qolka lama fahmin.",
        roomNotFound: "Qolka lama helin.",
        roomMismatch: "Koodhka qolka lama jaanqaadayo.",
        roomFull: "Qolku wuu buuxaa.",
        notJoined: "Marka hore ku biir qolka.",
        waitingForOpponent: "Sug ciyaaryahanka kale.",
        notYourTurn: "Wareeggaaga ma aha.",
        wrongPhase: "Wejiga ciyaartu tallaabadan ma qaadan karo.",
        pointOccupied: "Bartaas dhagax ayaa yaal.",
        pointEmpty: "Bartaas way bannaan tahay.",
        notOpponentPiece: "Dooro dhagax ka soo horjeeda.",
        notOwnPiece: "Dooro dhagaxaaga.",
        notAdjacent: "Bartaas kuma xigto.",
        destinationOccupied: "Meesha loo socdo dhagax ayaa yaal.",
        noPiecesInHand: "Dhagax gacanta ku haray ma jiro.",
        alreadyRemovedInitial: "Dhagax bilow ah horay ayaad u saartay.",
        notSpaceMaking: "Dhaqaaqaas meel bannayn sharci ah ma aha.",
        unsupportedAction: "Tallaabadaas lama taageero.",
        notClaimable: "Guusha hadda lama qaadan karo.",
        // TODO(translation-review): H1 error copy.
        savingEarlierGames:
          "Ciyaarihii hore weli waa la kaydinayaa; dib-u-ciyaarka mar kale isku day wax yar kadib.",
        staleMatch: "Tallaabadaas waxay ku socotay ciyaar dhammaatay.",
        // TODO(translation-review): Review the rated-play errors before public enablement.
        consentClosed: "Nooca ciyaarta hadda lama beddeli karo.",
        consentUnavailable: "Tartan looma heli karo qolkan.",
        disclosureOutdated:
          "Xeerarka Tartanka waa la cusboonaysiiyay; fadlan dib u soo rar bogga.",
        ratedOnlyRematch:
          "Kulanka degdegga ah dib-u-ciyaarkiisu waa Tartan oo keliya.",
        ratedPlayDisabled:
          "Tartanku hadda waa hakad; ciyaartu waa Saaxiibtinimo.",
        rematchUnavailable:
          "Dib-u-ciyaar waxaa la codsan karaa marka ciyaartu dhammaato.",
        rateLimited: "Codsiyo badan ayaa yimid; sug wax yar.",
        identityInvalid: "Aqoonsiga koontada lama xaqiijin.",
        identityExpired:
          "Ogolaanshaha koontadu wuu dhacay; fadlan dib u tijaabi.",
        identityScope: "Ogolaanshahan qolkan looguma talagelin.",
        identityReplayed: "Ogolaanshahan mar hore ayaa la isticmaalay.",
        identityUnavailable:
          "Aqoonsiga koontada lama heli karo hadda; fadlan dib u tijaabi.",
        tooManyRooms: "Qolal badan ayaad furtay; mid isticmaal ama sug.",
        capacityFull: "Adeeggu hadda wuu buuxaa; mar kale isku day.",
        turnstileFailed: "Hubinta amniga lama dhammaystirin.",
        messageTooLarge: "Fariintu way ka weyn tahay inta la oggol yahay.",
        createFailed: "Qolka lama samayn karo hadda.",
      },
      form: {
        namePlaceholder: "Magacaaga",
        codePlaceholder: "ABCD1234",
        // TODO(translation-review): Confirm this short busy label before release.
        busy: "Fadlan sug...",
      },
    },
    pwa: {
      offline: {
        title: "Qalabku khadka kama jiro",
        body: "Ciyaarta qalabkan way sii shaqaynaysaa haddii boggu horay u kaydsanaa.",
      },
      offlineReady: {
        title: "Shaxda waa diyaar offline",
        body: "Ciyaarta qalabkan hadda waa la furi karaa marka khadku maqanyahay.",
      },
      update: {
        title: "Cusboonaysiin ayaa diyaar ah",
        body: "Nooc cusub ayaa la helay.",
        action: "Cusboonaysii",
      },
      install: {
        title: "Ku rakib Shaxda",
        body: "Ku dar qalabka si ciyaarta qalabkan si fudud loogu furo.",
        action: "Rakib",
        dismiss: "Hadda ma aha",
      },
    },
    aiLevels: {
      fudud: "fudud",
      adag: "adag",
    },
  },
} as const;

export const siteContent = {
  so: {
    metadata: {
      description: publicDescription,
      ogImageAlt: "Loox shaxda ah iyo magaca Shaxda",
    },
    neutralMember: "Xubin la tirtiray",
    nav: {
      history: "Ciyaarahayga",
      // TODO(translation-review)
      relatedArticles: "Maqaallo kale oo ku saabsan shaxda",
      home: "Hoy",
      learn: "Baro",
      learnRules: "Baro xeerarka",
      // TODO(translation-review): confirm the article navigation labels.
      shaxGuide: "Hagaha shaxda",
      faq: "Su'aalaha",
      help: "Caawin",
      legal: "Sharciga",
      login: "Gal",
      register: "Isdiiwaangeli",
      profile: "Boggaaga",
      account: "Akoon",
      completeRegistration: "Dhammee isdiiwaangelinta",
      logout: "Ka bax akoonka",
      localPlay: "Ciyaar qalabkan",
      onlinePlay: "Ciyaar marti ah",
    },
    topBar: {
      pendingDeletion: "Akoonka waa la tirtirayaa",
      brandLabel: "Tag hoyga Shaxda",
      actionsLabel: "Ficillada bogga",
      menuLabel: "Fur ficillo kale",
      menuShort: "Kale",
      accountLabel: "Fur liiska akoonka",
      accountShort: "Akoon",
      accountPanelLabel: "Liiska akoonka",
      menuPanelLabel: "Ficillo kale",
      groupPages: "Bogagga",
      groupGame: "Ciyaarta",
      groupAccount: "Akoonka",
      skipToContent: "U bood nuxurka",
    },
    footer: {
      tagline: "Shaxda Soomaali keliya, si fudud loogu barto loona ciyaaro.",
    },
    // TODO(translation-review): Confirm the admin statistics and forbidden copy.
    adminStats: {
      title: "Tirakoobka gudaha",
      lastRun: "Xisaabintii ugu dambeysay",
      lastCompleteDay: "Maalintii ugu dambeysay ee la xisaabiyey",
      missingYesterday: "Tirooyinka shalay weli lama xisaabin.",
      browsers: "Biraawsarro firfircoon",
      accounts: "Akoonno firfircoon",
      activityNote:
        "Tirooyinkani waa qiyaas. Kuwani ma aha tirada dadka; labada lama isku darin.",
      today: "Maanta ilaa hadda",
      registrations: "Diiwaangelin cusub",
      local: "Ciyaaraha maxalliga ah (qiyaas)",
      started: "La bilaabay",
      completed: "La dhammeeyey",
      completionRate: "Heerka dhammaystirka",
      online: "Ciyaaraha khadka",
      onlineRooms: "Qolalka khadka",
      onlineInvite: "Ciyaaraha martiqaadka",
      onlineQuick: "Ciyaar-helidda degdegga ah",
      onlineGuest: "Marti",
      onlineAccount: "Laba akoon",
      onlineCreatorAccount: "Akoon",
      created: "La sameeyey",
      joined: "La galay",
      saved: "Ciyaaraha akoonka ee la kaydiyey",
      savedRated: "Tartan",
      savedFriendly: "Saaxiibtinimo",
      weeklyReturning: "Ciyaartoyda soo laabatay toddobaadka xiga",
      cohorts: "Soo laabashada maalinta 7aad iyo 30aad",
      cohortD7: "Maalinta 7aad",
      cohortD30: "Maalinta 30aad",
      cohortWithin7: "Toddobada maalmood ee ugu horreeya",
      weekOf: "Toddobaadka ka bilaabma (UTC)",
      players: "Ciyaartoy",
      returningShare: "Saamiga soo laabtay",
      waitingForWeeks: "Ha go'aamin ka hor laba toddobaad oo dhammaystiran.",
      immature: "Weli ma dhammaystirna",
      unrecorded: "Weli lama diiwaangelin.",
      recordedSince: "La diiwaangeliyey laga bilaabo",
      day: "Maalinta (UTC)",
      days: { "1d": "1 maalin", "7d": "7 maalmood", "30d": "30 maalmood" },
      // TODO(translation-review): New. Apple client-secret renewal warning.
      appleSecrets: "Sirta macmiilka Apple",
      secretDays: "{days} maalmood ayaa ka hadhay",
      secretUnknown: "Lama dejin ama lama akhriyi karo",
      secretRenew: "Dib u cusboonaysii (runbook §7.1)",
    },
    errorPage: {
      forbidden: {
        title: "Boggan waa xiran yahay",
        description: "Akoonkaagu ma laha ogolaansho uu ku furo boggan.",
      },
      notFound: {
        title: "Bogga lama helin",
        description: "Bogga aad raadinayso ma jiro ama waa laga saaray boggan.",
      },
      unexpected: {
        title: "Waxbaa khaldamay",
        description:
          "Bogga lama soo bandhigi karo hadda. Fadlan mar kale isku day.",
      },
      homeCta: "Ku noqo hoyga",
      learnCta: "Baro shaxda",
    },
    pages: {
      home: {
        path: "/",
        title: "Shaxda",
        description: publicDescription,
        heroEyebrow: "Ciyaar dhaqameed Soomaali ah",
        heroTitle: "Shaxda",
        heroBody:
          "Bar xeerarka shaxda, ciyaar laba qof oo hal qalab wada jooga, kadibna la ciyaar marti aad xiriiriye u dirto marka qaybtaas diyaar noqoto.",
        primaryCta: "Ciyaar qalabkan",
        secondaryCta: "Ciyaar marti ah",
        highlights: [
          "Loox ka kooban saddex afar-gees oo isku xiran iyo 24 barood.",
          "Labada ciyaaryahan midkiiba wuxuu leeyahay 12 dhagax.",
          "Jare, irmaan, difaac, iyo dhaqdhaqaaq qorshaysan ayaa ciyaarta dhisa.",
        ],
        sections: [
          {
            title: "Maxay tahay shaxda?",
            body: "Shaxda waa ciyaar xeelad ah oo laba qof wada ciyaaraan. Ciyaaryahanku wuxuu isku dayaa inuu sameeyo jare, difaaco dhagaxiisa, kana faa'iideysto fursadaha qabashada.",
          },
          {
            title: "Qaab casri ah",
            body: "Boggan wuxuu isu keenayaa sharaxaad, barasho, xeerar, iyo waddooyin lagu ciyaaro iyadoo nuxurka ciyaarta dhaqanka ah la ilaalinayo.",
          },
          {
            title: "Bilow fudud",
            body: "Haddii aad cusub tahay ama aad rabto xeerarka oo dhan, ka bilow bogga Baro; hagahaas ayaa tallaabo tallaabo kuu diyaarinaya ciyaarta.",
          },
        ],
      },
      learn: learnContentSo,
      legal: legalContentSo,
      // TODO(translation-review): A native/fluent Somali reviewer must verify
      // the V1.1-A identity and privacy copy before release.
      login: {
        path: "/login",
        title: "Gal Shaxda",
        // TODO(translation-review): Google-or-Apple wording, new with web Apple sign-in.
        description:
          "Ku gal Google ama Apple si aad u yeelato aqoonsi joogto ah.",
        eyebrow: "Akoon joogto ah",
        body: "Shaxda waxay Google ama Apple uga qaadataa iimaylka la xaqiijiyay si gelitaanka loo sugo. Magacaaga si guud looma kaydiyo.",
        google: "Ku sii wad Google",
        // TODO(translation-review): Confirm the Apple sign-in button label.
        apple: "Ku sii wad Apple",
        registerLink: "Akoon cusub samayso",
        loading: "Google ayaa la furayaa…",
        // TODO(translation-review): New with web Apple sign-in.
        appleLoading: "Apple ayaa la furayaa…",
        failure: "Gelitaanku ma hirgelin. Fadlan mar kale isku day.",
      },
      register: {
        path: "/register",
        title: "Dhammee isdiiwaangelinta",
        description: "Dooro magaca dadweynaha iyo sawirka akoonkaaga.",
        eyebrow: "Magacaaga Shaxda",
        signedOutBody:
          "Marka hore Google ku gal. Kadib adiga ayaa si cad u xaqiijinaya magaca dadweynaha.",
        body: "Dooro magac ka kooban 3 ilaa 20 xaraf: a–z, 0–9, iyo calaamadda _. Xaqiijinta kadib beddelka xiga wuxuu furmayaa 30 maalmood kadib.",
        usernameLabel: "Magaca dadweynaha",
        suggestionsLabel: "Talooyin",
        avatarLabel: "Sawirka bogga",
        initialAvatar: "Xarafka magaca",
        googleAvatar: "Sawirka Google",
        googleDisclosure:
          "Haddii aad doorato sawirka Google, biraawsarka booqdaha wuxuu sawirka ka codsanayaa Google.",
        confirm: "Xaqiiji akoonka",
        google: "Ku sii wad Google",
      },
      account: {
        path: "/account",
        title: "Akoonkaaga",
        description: "Maamul magaca dadweynaha iyo sawirka boggaaga.",
        usernameLabel: "Magaca dadweynaha",
        emailLabel: "Iimaylka gaarka ah",
        joinedLabel: "Ku biiray",
        nextChangeLabel: "Beddelka magaca wuxuu furmayaa",
        profileLink: "Fur bogga dadweynaha",
        historyLink: "Ciyaarahayga",
        shareProfile: "La wadaag boggayga",
        saveUsername: "Kaydi magaca",
        saveAvatar: "Kaydi sawirka",
        logout: "Ka bax akoonka",
        deleteTitle: "Tirtiridda akoonka",
        deleteLink: "Tirtir akoonkayga",
        deleteBody:
          "Waxaad codsan kartaa in akoonkaaga la tirtiro. Waxaad ka noqon kartaa 7 maalmood gudahood.",
      },
      // TODO(translation-review): Review the history and match detail copy.
      history: {
        path: "/history",
        title: "Ciyaarahayga",
        description: "Liiska ciyaaraha aad akoonkaaga ku ciyaartay.",
        eyebrow: "Taariikhda ciyaaraha",
        summary: {
          caption: "Dhammaan ciyaarahaaga la kaydiyay",
          games: "Ciyaaro",
          winRate: "Heerka guusha",
          streak: "Isku xigxig",
          form: "Natiijooyinkii u dambeeyay",
        },
        streak: {
          win: "{n} guul oo isku xigxiga",
          loss: "{n} guuldarro oo isku xigxiga",
          draw: "{n} barbaro oo isku xigxiga",
          capped: "{n}+",
        },
        formMarks: { win: "G", loss: "K", draw: "B" },
        filters: {
          label: "Shaandhee ciyaaraha",
          all: "Dhammaan",
          wins: "Guulaha",
          losses: "Guuldarrooyinka",
          draws: "Barbarooyinka",
          rated: "Tartan",
          friendly: "Saaxiibtinimo",
        },
        row: {
          outcome: { win: "Guul", loss: "Guuldarro", draw: "Barbaro" },
          quick: "Kulan degdeg ah",
          pieces: "Dhagaxa haray",
          duration: "Muddada",
          opponent: "Ka soo horjeeda",
          playedAt: "Taariikhda",
          result: "Natiijada",
          view: "Eeg ciyaarta",
        },
        endReasons: {
          opponentBelowThree: "Wax ka yar saddex dhagax",
          opponentCapturedAll: "Dhammaan waa la qabtay",
          resignation: "Is dhiibid",
          drawTermination: "Barbaro",
          bothBlocked: "Labaduba xanniban",
          forcedJareSpaceMaking: "Jare qasab ah",
          abandoned: "Ka bixid",
          idle: "Hakad",
        },
        older: "Ciyaaro ka hor",
        first: "Ku noqo bogga koowaad",
        emptyFiltered: "Shaandhadan ciyaar kuma jirto.",
        empty: {
          title: "Weli ciyaar lama kaydin",
          body: "Ciyaaraha aad la ciyaarto akoon kale ayaa halkan ku kaydsama. Ciyaaraha martida lama kaydiyo.",
        },
        durationUnits: { hours: "s", minutes: "daq", seconds: "il" },
      },
      match: {
        path: "/match/[id]",
        title: "Ciyaar Shaxda ah",
        description: "Faahfaahinta ciyaar Shaxda ah.",
        pageTitle: "{a} iyo {b}",
        pageDescription: {
          win: "{winner} ayaa ka guuleystay {loser} ciyaar Shaxda ah.",
          draw: "{a} iyo {b} waxay ku kala tageen barbaro.",
        },
        headline: { win: "{winner} ayaa guuleystay", draw: "Barbaro" },
        playerResult: { win: "Guuleystay", loss: "Khasaaray", draw: "Barbaro" },
        youLabel: "Adiga",
        onlineEndReasons: {
          abandoned: "{name} wuu ka baxay ciyaarta.",
          idle: "{name} wuu hakaday, wareeggiisiina wuu dhaafay.",
        },
        modes: { quick: "Kulan degdeg ah", invite: "Casuumaad" },
        details: {
          heading: "Faahfaahinta ciyaarta",
          playedAt: "Taariikhda",
          utc: "UTC",
          duration: "Muddada",
          mode: "Nooca",
          startingSeat: "Bilaabay",
          pieces: "Dhagaxa haray",
          captures: "Qabashooyin",
          actions: "Tallaabooyin",
          firstAdvantage: "Horrayn",
          undecided: "Lama go'aamin",
          firstAdvantageBy: {
            placementJare: "jare intii dhigista",
            noJareFallback: "jare la'aan, ciyaaryahanka labaad",
          },
        },
        privateNote: "Ciyaartan waxaa arki kara labada ciyaaryahan oo keliya.",
        share: {
          action: "La wadaag ciyaarta",
          statusLabel: "Xaaladda wadaagista",
          shareTitle: "{a} iyo {b} — Shaxda",
          shareText: "Eeg ciyaartan Shaxda ah.",
          shared: "Ciyaarta waa la wadaagay.",
          copied: "Xiriiriyaha ciyaarta waa la koobiyeeyay.",
          failed: "Wadaagiddu ma shaqayn. Xiriiriyaha gacanta ku koobi.",
        },
      },
      profile: {
        path: "/u/[username]",
        title: "Bogga ciyaaryahanka",
        description: "Bog dadweyne oo ciyaaryahan Shaxda ah.",
        // Only the public username may appear in the title, the description or
        // the share payload; the account email, the Google name and the user id
        // stay private.
        pageTitle: "@{username}",
        pageDescription: "Bogga dadweynaha ee @{username} ee ciyaarta Shaxda.",
        memberLabel: "Ciyaaryahan Shaxda",
        // TODO(translation-review): A native/fluent Somali reviewer must verify
        // this profile sharing copy before release.
        share: {
          action: "La wadaag bogga",
          statusLabel: "Xaaladda wadaagista",
          shareTitle: "@{username} — Shaxda",
          shareText: "Eeg bogga Shaxda ee @{username}.",
          shared: "Bogga waa la wadaagay.",
          copied: "Xiriiriyaha bogga waa la koobiyeeyay.",
          failed: "Wadaagiddu ma shaqayn. Xiriiriyaha gacanta ku koobi.",
        },
      },
    },
    // TODO(translation-review)
    rating: {
      label: "Darajo",
      pending: "Waa la xisaabinayaa",
      updating: "Darajooyinka waa la cusboonaysiinayaa",
      provisional: "Darajo ku meel gaar ah",
      change: "Isbeddelka darajada: {delta}",
      unrated: "Weli darajo ma laha",
      corrected: "Darajada waa la saxay",
    },
    progression: progressionSo,
    // TODO(translation-review): Review the account deletion flow and disclosures.
    accountDelete: {
      title: "Tirtir akoonkaaga",
      confirmUsername: "Qor magacaaga dadweynaha si aad u xaqiijiso",
      confirmEmail: "Qor iimaylka akoonkaaga si aad u xaqiijiso",
      effects: [
        "Isla markiiba bogga dadweynaha waa la xirayaa, ciyaar akoon oo cusub ma bilaabi kartid, qalab kasta oo aad ku jirtana waa lagaa saarayaa.",
        "Ciyaar hadda socota way dhammaan kartaa, laakiin haddii xiriirku go'o dib ugu soo laaban kari maysid.",
        // TODO(translation-review): Provider-neutral wording for Google and Apple.
        "Toddoba maalmood kadib tirtiriddu waa kama dambays. Ilaa markaas ku gal akoonkaaga oo ka noqo.",
        'Ciyaarihii la kaydiyay iyo natiijooyinkooda waa la hayaa. Magacaaga waxaa beddelaya "Xubin la tirtiray".',
        "Magacyadaada dadweyne way xirnaanayaan 30 maalmood tirtiridda kadib, kadibna qof kasta ayaa qaadan kara.",
        // TODO(translation-review): Provider-neutral wording for Google and Apple.
        "Haddii aad mar kale gasho tirtiridda kadib, akoon cusub ayaa la furayaa.",
      ],
      acknowledge:
        "Waan fahmay in tirtiriddu noqonayso kama dambays 7 maalmood kadib.",
      submit: "Codso tirtiridda",
      reauth: "Mar kale Google ku gal",
      // TODO(translation-review): New with web Apple sign-in; the body and
      // `requested` became provider-neutral.
      reauthApple: "Mar kale Apple ku gal",
      reauthBody: "Ammaan darteed, mar kale gal kahor intaadan codsan.",
      requested:
        "Codsiga waa la kaydiyay. Si aad uga noqoto, mar kale gal kahor waqtigaas.",
      // TODO(translation-review): New. Apple's manual revoke path (TN3194);
      // the iOS menu names stay as the device shows them.
      appleRevoke:
        "Haddii aad Apple ku gashay, Apple ID-gaaga waxaad Shaxda kaga joojin kartaa iPhone-ka: Settings → magacaaga → Sign-In & Security → Sign in with Apple → Shaxda → Stop Using Apple ID.",
      pendingTitle: "Akoonkaaga waa la tirtirayaa",
      pendingBody: "Tirtiriddu waxay noqonaysaa kama dambays waqtigan",
      finalizing:
        "Muddadii laga noqon karay way dhammaatay. Tirtiridda waa la dhammaystirayaa.",
      cancel: "Ka noqo tirtiridda",
      cancelled:
        "Waad ka noqotay tirtiridda. Akoonkaagu sidii hore ayuu u shaqaynayaa.",
      errors: {
        confirmMismatch: "Qoraalku ma waafaqsana. Fadlan mar kale isku day.",
        acknowledgeRequired: "Fadlan calaamadee xaqiijinta.",
        differentAccount:
          "Waxaad gashay akoon kale. Ku gal akoonka aad rabto inaad tirtirto.",
        tooLateToCancel: "Muddadii laga noqon karay way dhammaatay.",
        requestFailed: "Codsiga lama kaydin. Fadlan mar kale isku day.",
        // TODO(translation-review): Provider-neutral wording for Google and Apple.
        reauth: "Ammaan darteed, mar kale gal kahor intaadan codsan.",
      },
    },
    accountErrors: {
      taken: "Magacan qof kale ayaa qaatay ama waa naanays hore.",
      cooldown: "Magaca mar kale waxaad beddeli kartaa {date}.",
      // TODO(translation-review): covers reserved and filtered names (UGC safety).
      reserved: "Magacan lama oggola. Dooro magac kale.",
      invalid: "Magacu waa inuu noqdaa 3–20 xaraf oo ah a–z, 0–9, ama _.",
      alreadyComplete: "Akoonkan horay ayaa loo dhammeeyay.",
      unchanged: "Magacani waa magacaaga hadda.",
      missing: "Akoonka lama helin. Fadlan mar kale gal.",
      saved: "Isbeddelka waa la kaydiyay.",
    },
  },
} as const;

export type Locale = (typeof locales)[number];
