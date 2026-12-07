export const legalSectionIds = [
  "guudmar",
  "xogta",
  "kaydka-qalabka",
  "akoonka",
  "ciyaarta-martida",
  "cabbiraadda",
  "ilaalinta",
  "adeegyada",
  "carruurta",
  "xuquuqda",
  "shuruudaha",
  "isticmaal-fiican",
  "milkiyadda",
  "dammaanad",
  "isbeddel",
  "xiriirka",
] as const;

export type LegalSectionId = (typeof legalSectionIds)[number];

interface LegalDetail {
  term: string;
  detail: string;
}

interface LegalSection {
  id: LegalSectionId;
  heading: string;
  paragraphs: readonly string[];
  bullets: readonly string[];
  details: readonly LegalDetail[];
  notes: readonly string[];
}

export interface LegalPageContent {
  path: "/legal";
  title: string;
  description: string;
  hero: {
    eyebrow: string;
    heading: string;
    intro: string;
  };
  lastUpdatedLabel: string;
  lastUpdated: string;
  sections: readonly LegalSection[];
}

// TODO(translation-review): The account, D1, and online-seat copy added for
// V1.1-A/A2 (sections guudmar, xogta, kaydka-qalabka, akoonka,
// ciyaarta-martida, adeegyada, carruurta, xuquuqda, shuruudaha, and
// isticmaal-fiican) must be verified by a native/fluent Somali reviewer before
// release. It describes only what is live; it must not promise later features.
export const legalContentSo = {
  path: "/legal",
  title: "Sharciga iyo asturnaanta",
  description:
    "Akhri sida Shaxda u kaydiso una isticmaasho xogta, iyo shuruudaha lagu isticmaalo bogga, akoonka, iyo ciyaarta.",
  hero: {
    eyebrow: "Asturnaanta iyo shuruudaha isticmaalka",
    heading: "Sharciga iyo asturnaanta",
    intro:
      "Boggan wuxuu hal meel ku sharxayaa xogta Shaxda qabato, sababta loo qabto, muddada la hayo, iyo shuruudaha isticmaalka adeegga.",
  },
  lastUpdatedLabel: "Cusboonaysiin ugu dambeeyay",
  lastUpdated: "7 Diseembar 2026",
  sections: [
    {
      id: "guudmar",
      heading: "Waxa boggani daboolayo",
      paragraphs: [
        "Shaxda waa adeeg bilaash ah oo lagu barto laguna ciyaaro ciyaarta dhaqameed ee shaxda. Shaxda Game PLC ayaa maamula bogga, akoonka Shaxda, iyo adeegga ciyaarta khadka.",
        "Qaybaha asturnaantu waxay sharxayaan xogta ku jirta qalabkaaga, xogta akoonka haddii aad Google ku gasho, xogta loo diro adeegga marka aad khadka ku ciyaarto, iyo adeeg bixiyeyaasha boggu adeegsado. Qaybaha shuruuduhu waxay qeexayaan sida adeegga loo isticmaali karo.",
      ],
      bullets: [],
      details: [],
      notes: [
        "Ha u qaadan qoraalkan talo sharci. Xuquuqda aad sharciga ku leedahay waxay ku xirnaan kartaa meesha aad joogto.",
      ],
    },
    {
      id: "xogta",
      heading: "Xogta Shaxda isticmaasho",
      paragraphs: [
        "Akoonku waa ikhtiyaari. Waxaad ku ciyaari kartaa marti ahaan adigoon akoon samaysan: martidu waxay doorataa magac bandhig, qalabkuna wuxuu samaystaa aqoonsi marti oo aan kala sooc lahayn. Haddii aad Google ku gasho, waxaad yeelanaysaa akoon leh magac dadweyne oo joogto ah iyo bog dadweyne.",
        "Xogta akoonka waxaa lagu kaydiyaa kaydka xogta Shaxda. Ciyaaraha martida iyo ciyaaraha akoonkaba wax joogto ah laguma qoro kayd xogeed marka ay dhammaadaan.",
      ],
      bullets: [
        "Xogta qalabka: ciyaarta maxalliga ah, aqoonsiga martida, magaca bandhigga, dookha codka, iyo xusuusta diidmada rakibidda.",
        "Xogta akoonka: iimaylka Google ee la xaqiijiyay, aqoonsiga Google iyo xogta gelitaanka ee Google soo diro, magaca dadweynaha iyo magacyadii hore, dookha sawirka, iyo diiwaanka fadhiyada gelitaanka.",
        "Xogta qolka: aqoonsiyada martida ama akoonka, magacyada bandhigga ama magacyada dadweynaha, koodhka qolka, xaaladda ciyaarta, iyo waqtiyada hawsha.",
        "Xogta ilaalinta: cinwaanka IP-ga, waqtiyada isku dayga qol-samaynta, iyo calaamadaha biraawsarka ama qalabka ee hubinta amniga.",
        "Xogta cabbirka: jidka bogga, halka booqashadu ka timid, waddanka, biraawsarka, nidaamka qalabka, iyo nooca qalabka.",
      ],
      details: [],
      notes: [],
    },
    {
      id: "kaydka-qalabka",
      heading: "Waxa ku kaydsan qalabkaaga",
      paragraphs: [
        "Shaxda waxay biraawsarkaaga ku kaydisaa ciyaarta maxalliga ah iyo dookhyo kooban. Nuqulladan qalabka ku jira si toos ah looguma raro kayd xogeed dhexe. Haddii aad Google ku gasho, biraawsarku wuxuu sidoo kale kaydiyaa cookie fadhi oo lagama maarmaan ah; qaybta akoonka ayaa sharxaysa.",
        "Si ciyaarta maxalliga ahi u shaqayn karto marka khadku maqan yahay, biraawsarku wuxuu qalabka ku kaydiyaa faylasha bogga, sawirrada, iyo codadka. Kaydkan waxaa laga saari karaa dejimaha biraawsarka ama marka barnaamijka laga tirtiro qalabka.",
      ],
      bullets: [],
      details: [
        {
          term: "Ciyaarta maxalliga ah",
          detail:
            "Xaaladda ciyaarta maxalliga ah; waxay ku jirtaa qalabkaaga oo keliya.",
        },
        {
          term: "Aqoonsiga martida",
          detail:
            "Aqoonsi aan kala sooc lahayn oo qalabku sameeyo; waxaa loo diraa server-ka marka aad qol marti ah gasho.",
        },
        {
          term: "Magaca bandhigga",
          detail:
            "Magaca bandhigga; wuxuu ku sii jiraa qalabkaaga, waxaana loo diraa server-ka marka aad qol marti ah gasho.",
        },
        {
          term: "Dookha codka",
          detail:
            "Dookha ah in codadka ciyaartu shidan yihiin ama dansan yihiin.",
        },
        {
          term: "Soo-jeedinta rakibidda",
          detail: "Xusuusta ah inaad hadda diidday soo-jeedinta rakibidda.",
        },
      ],
      notes: [],
    },
    {
      id: "akoonka",
      heading: "Akoonka Google iyo bogga dadweynaha",
      paragraphs: [
        "Marka aad Google ku gasho, Google wuxuu Shaxda u soo diraa aqoonsigaaga Google, iimaylkaaga la xaqiijiyay, magacaaga, xiriiriyaha sawirkaaga, iyo calaamadaha gelitaanka. Magacaaga Google looma isticmaalo magac ahaan, meelna lagama muujiyo Shaxda. Shaxda uma adeegsato gelitaanka Google inay adeegyada kale ee Google wax ka akhrido.",
        "Kadib waxaad doorataa magac dadweyne iyo sawirka bogga. Magaca dadweynaha iyo sawirka aad doorato ayaa ka muuqda bogga dadweynaha ee akoonkaaga iyo qolalka ciyaarta khadka. Iimaylka, aqoonsiga Google, iyo aqoonsiga gudaha ee akoonku waa gaar; lama tuso ciyaartoyda kale ama booqdayaasha.",
      ],
      bullets: [],
      details: [
        {
          term: "Iimaylka Google",
          detail:
            "Waa gaar. Waxaa loo isticmaalaa in akoonka Google lagu xiro akoonka Shaxda, waxaadna ku aragtaa bogga akoonkaaga oo keliya.",
        },
        {
          term: "Magaca dadweynaha",
          detail:
            "Waa dadweyne. Waxaa la beddeli karaa 30 maalmood kasta. Magacyadii hore way xafidan yihiin oo qof kale ma qaadan karo, xiriiriyaha bogga ee magac hore wuxuu u gudbaa magacaaga hadda.",
        },
        {
          term: "Sawirka bogga",
          detail:
            "Caadi ahaan waa xarafka magacaaga. Xiriiriyaha sawirka Google waa la kaydiyaa, laakiin ma muuqdo ilaa aad doorato. Haddii aad doorato sawirka Google, biraawsarka booqdaha wuxuu sawirka ka codsanayaa Google.",
        },
        {
          term: "Fadhiga gelitaanka",
          detail:
            "Cookie lagama maarmaan ah ayaa biraawsarkaaga kugu haya adigoo galsan. Shaxda waxay kaydisaa fadhiga, waqtiyadiisa, cinwaanka IP-ga, iyo macluumaadka biraawsarka si akoonka loo ilaaliyo. Fadhigu wuxuu dhacaa 7 maalmood oo aan la isticmaalin kadib, ama marka aad akoonka ka baxdo.",
        },
        {
          term: "Habka gelitaanka Google",
          detail:
            "Inta gelitaanku socdo, cookie gaaban oo ugu badnaan 5 daqiiqo ah iyo diiwaan ku-meel-gaar ah oo ugu badnaan 10 daqiiqo ah ayaa hubiya in jawaabta Google ay adiga kuu socoto.",
        },
      ],
      notes: [
        "Xogta akoonka waxay jirtaa ilaa akoonka la tirtiro. Si aad u codsato in akoonkaaga la tirtiro, la xiriir hi@shaxda.app.",
      ],
    },
    {
      id: "ciyaarta-martida",
      heading: "Xogta qolalka ciyaarta khadka",
      paragraphs: [
        "Marka aad samayso ama gasho qol marti ah, aqoonsiga martida iyo magaca bandhigga waxaa loo diraa server-ka ciyaarta ee Shaxda. Waxaa lagu hayaa qolka si labada ciyaaryahan loo kala garto, xaaladda ciyaartana loo waafajiyo.",
        "Haddii aad akoonkaaga ku ciyaarto, boggu wuxuu server-ka ciyaarta u diraa xaqiijin saxiixan oo muddo gaaban shaqaysa. Xaqiijintu waxay sidaa aqoonsiga gudaha ee akoonka, magaca dadweynaha, iyo sawirka la doortay. Qolku wuxuu aqoonsiga gudaha u hayaa si gaar ah si kursigu akoonkaaga ugu xirnaado; ciyaaryahanka kale wuxuu arkaa magaca dadweynaha iyo sawirka oo keliya. Iimaylka iyo cookie-ga gelitaanka looma diro server-ka ciyaarta.",
        "Xaaladda qolka waxaa ka mid ah boosaska ciyaartoyda, magacyada bandhigga, looxa, wareegga, iyo waqtiyada xiriirka. Server-ku wuxuu hubiyaa tallaabo kasta oo ciyaarta khadka ah. Qof haysta koodhka ama xiriiriyaha qolka ayaa isku dayi kara inuu qolka galo.",
      ],
      bullets: [],
      details: [
        {
          term: "Aqoonsiga martida",
          detail:
            "Waxaa lagu sameeyaa qalabkaaga, laakiin waxaa loo diraa server-ka oo qolka lagu hayaa inta fadhigu socdo.",
        },
        {
          term: "Xaaladda ciyaarta",
          detail:
            "Xaaladda qolka oo dhan waa la tirtiraa 60 daqiiqo oo firfircoonaan la'aan ah kadib.",
        },
      ],
      notes: [
        "La wadaag xiriiriyaha qolka qofka aad rabto inaad la ciyaarto oo keliya, hana u adeegsan magaca bandhigga xog gaar ah oo xasaasi ah.",
      ],
    },
    {
      id: "cabbiraadda",
      heading: "Cabbirka booqashada",
      paragraphs: [
        "Shaxda waxay isticmaali kartaa adeeg cabbir booqasho oo aan isticmaalin cookie ama kayd qalab. Adeeggaasi wuxuu helaa cabbirro la isku geeyey oo ku saabsan booqashada.",
        "Cabbirrada waxaa ka mid noqon kara jidka bogga, bogga ama goobta booqashada laga yimid, waddanka, biraawsarka, nidaamka qalabka, iyo haddii qalabku yahay kombiyuutar, moobil, ama tablet. Xogtan waxaa la hayaa ugu badnaan lix bilood.",
      ],
      bullets: [],
      details: [],
      notes: [],
    },
    {
      id: "ilaalinta",
      heading: "Xaddidaadda codsiyada iyo hubinta amniga",
      paragraphs: [
        "Si loo yareeyo samaynta qolal badan iyo isticmaalka otomaatiga ah, Shaxda waxay muddo gaaban haysaa cinwaanka IP-ga ee qofka qolka sameeya iyo waqtiyada isku dayga.",
        "Marka qol la samaynayo, boggu wuxuu samaynayaa hubin amni oo kala saarta qof iyo aalad otomaatig ah. Hubintani waxay adeeg bixiyaha amniga u dirtaa cinwaanka IP-ga iyo calaamado biraawsar iyo qalab, waxayna biraawsarkaaga ku dhigi kartaa cookie amni.",
      ],
      bullets: [],
      details: [
        {
          term: "Cinwaanka IP-ga iyo waqtiyada isku dayga",
          detail:
            "Waxay ku jiri karaan diiwaanka qolalka ilaa 70 daqiiqo laga bilaabo samaynta qolka, dabadeedna si otomaatig ah ayaa loo tirtiraa.",
        },
        {
          term: "Xaaladda qolka ciyaarta",
          detail:
            "Tani waa muddo kale: qolka waxaa la tirtiraa 60 daqiiqo oo firfircoonaan la'aan ah kadib, ee ma aha 60 daqiiqo laga bilaabo samaynta.",
        },
      ],
      notes: [],
    },
    {
      id: "adeegyada",
      heading: "Adeeg bixiyeyaasha iyo diiwaannada hawlgalka",
      paragraphs: [
        "Shaxda waxay isticmaashaa adeeg bixiyeyaal martigeliya bogga iyo server-yada, kaydiya xogta, bixiya hubinta amniga, iyo cabbira booqashada. Sidaas darteed xogta codsiyada, qolalka, iyo akoonka waxay dhex martaa nidaamyadooda. Google wuxuu bixiyaa gelitaanka akoonka.",
        "Server-yadu waxay qoraan diiwaanno hawlgal oo ka koobnaan kara macluumaad codsi, khaladaad, iyo xog farsamo oo lagu baaro cilladaha. Diiwaannadan waxaa la hayaa ugu badnaan toddobaad.",
      ],
      bullets: [
        "Adeeg bixiyeyaashani waxay xogta uga shaqayn karaan dalal kala duwan iyagoo raacaya heshiisyadooda iyo sharciyada khuseeya.",
        "Shaxda ma iibiso xogta martida ama akoonka, mana isticmaasho xayeysiis, lacag bixin, taageero ganacsi, ama xiriir iib.",
        "Kaydka xogtu wuxuu hayaa xogta akoonka oo keliya. Ciyaaraha, natiijooyinka, iyo xogta martida laguma hayo.",
      ],
      details: [],
      notes: [],
    },
    {
      id: "carruurta",
      heading: "Carruurta iyo xogta gaarka ah",
      paragraphs: [
        "Shaxda waa ciyaar dhaqameed ay qoysasku wada ciyaari karaan, laakiin adeeggu si gaar ah uguma talagelin ururinta xogta carruurta. Ha gelin magaca bandhigga ama magaca dadweynaha magaca buuxa, cinwaan, dugsi, ama xog kale oo lagu garan karo ilmo.",
        "Haddii waalid ama masuul u maleeyo in ilmo soo diray xog gaar ah oo aan loo baahnayn, wuxuu kala xiriiri karaa hi@shaxda.app. Haddii xogtu ku jirto akoon, sheeg magaca dadweynaha ee akoonkaas. Ciyaarta martida akoon ma leh, sidaas darteed aqoonsashada codsigu waxay ku xirnaan kartaa xogta la heli karo iyo qolka weli jira.",
      ],
      bullets: [],
      details: [],
      notes: [],
    },
    {
      id: "xuquuqda",
      heading: "Doorashooyinkaaga iyo codsiyada xogta",
      paragraphs: [
        "Xogta qalabkaaga ku kaydsan waxaad ka tirtiri kartaa dejimaha biraawsarka, ama waxaad ka saari kartaa barnaamijka la rakibay. Tani waxay tirtiri kartaa ciyaarta maxalliga ah, aqoonsiga martida, magaca bandhigga, iyo dookhyada ku jira qalabkaas.",
        "Xogta qolalka si otomaatig ah ayay u baaba'daa marka muddada firfircoonaan la'aantu dhammaato. Magaca dadweynaha iyo sawirka bogga waxaad ka beddeli kartaa bogga akoonkaaga. Si aad u weydiisato helitaan, sixid, tirtirid, oo ay ku jirto tirtiridda akoonka, ama xog dheeraad ah oo sharcigaagu kuu oggol yahay, la xiriir hi@shaxda.app. Ciyaarta martida akoon ma leh, sidaas darteed mararka qaar xog gaar ah laguma nisbayn karo adiga.",
      ],
      bullets: [],
      details: [],
      notes: [],
    },
    {
      id: "shuruudaha",
      heading: "Adeegga aad isticmaalayso",
      paragraphs: [
        "Markaad isticmaasho Shaxda, waxaad oggolaanaysaa shuruudahan inta sharcigu oggol yahay. Haddii aadan oggolayn, ha isticmaalin ciyaarta, akoonka, ama qaybaha kale ee adeegga.",
        "Adeeggu wuxuu bixiyaa bog waxbarasho, ciyaar laba qof oo hal qalab ah, qolal khadka ah oo laba qof ku ciyaaraan, iyo akoon ikhtiyaari ah oo Google lagu galo oo leh magac dadweyne iyo bog dadweyne. Ma bixiyo kayd joogto ah oo natiijooyinka ah, dib-u-ciyaar, ama ballanqaad ah in qol ama ciyaar dib loo soo celin karo.",
      ],
      bullets: [],
      details: [],
      notes: [],
    },
    {
      id: "isticmaal-fiican",
      heading: "Ciyaar caddaalad ah iyo ilaalinta adeegga",
      paragraphs: [
        "Isticmaal Shaxda si sharci ah, si caddaalad ah, oo ixtiraam leh. Adiga ayaa masuul ka ah magaca bandhigga ama magaca dadweynaha aad doorato, sawirka bogga aad doorato, iyo cidda aad la wadaagto xiriiriyaha qolka.",
      ],
      bullets: [
        "Ha dooran magac bandhig ama magac dadweyne oo aflagaado, handadaad, nacayb, ama qof kale iska dhigaya.",
        "Ha isku dayin inaad hareer marto hubinta amniga, xaddidaadaha codsiga, ama hubinta tallaabooyinka ciyaarta.",
        "Ha carqaladayn adeegga, ha gelin koodh waxyeello leh, hana isku dayin inaad gasho qol ama nidaam aadan fasax u haysan.",
        "Ha u isticmaalin adeegga fal sharci-darro ah ama waxyeello u geysanaya qof kale.",
      ],
      details: [],
      notes: [
        "Helitaanka adeegga waa la xaddidi karaa ama waa laga joojin karaa codsi, qalab, ama akoon si xun u isticmaala ama khatar geliya adeegga.",
      ],
    },
    {
      id: "milkiyadda",
      heading: "Dhaqanka, koodhka, iyo astaamaha",
      paragraphs: [
        "Shaxda iyo xeerarkeeda dhaqameed waa dhaxal dhaqameed Soomaaliyeed; boggani ma sheeganayo inuu leeyahay ciyaarta dhaqanka lafteeda. Sharaxaadda, koodhka, naqshadda, sawirrada, codadka, iyo astaamaha mashruuca waxaa laga yaabaa inay leeyihiin xuquuq gaar ah.",
        "Dhammaan xuquuqda astaamaha iyo hantida mashruuca way dhowran yihiin. Ha nuqulan hana qaybin hantida mashruuca adigoon fasax helin, marka laga reebo waxa sharcigu si cad kuu oggol yahay.",
      ],
      bullets: [],
      details: [],
      notes: [],
    },
    {
      id: "dammaanad",
      heading: "Helitaanka iyo xaddidaadda masuuliyadda",
      paragraphs: [
        "Shaxda waxaa lagu bixiyaa sida ay hadda tahay iyo inta la heli karo. Lama ballanqaadayo in adeeggu mar walba shaqaynayo, khalad la'aan yahay, amnigiisu dhammaystiran yahay, ama xogta qolka dib loo soo celin karo.",
        "Inta sharcigu oggol yahay, Shaxda Game PLC masuul kama aha khasaaro dadban, xog lunta, ciyaar go'da, ama waxyeello ka dhalata isticmaalka ama awood la'aanta isticmaalka adeegga. Qodobkani ma xaddidayo masuuliyad aanu sharcigu oggolayn in la xaddido.",
      ],
      bullets: [],
      details: [],
      notes: [],
    },
    {
      id: "isbeddel",
      heading: "Isbeddellada boggan iyo adeegga",
      paragraphs: [
        "Boggan waa la cusboonaysiin karaa marka adeeggu is beddelo, adeeg bixiye cusub la isticmaalo, ama sharci khuseeya is beddelo. Taariikhda kore ayaa la beddeli doonaa marka nuqul cusub la daabaco.",
        "Haddii isbeddelku muhiim yahay, ogeysiis muuqda ayaa lagu dari karaa bogga. Sii wadidda isticmaalka kadib isbeddelku waxay ku xirnaan doontaa waxa sharciga khuseeya oggol yahay.",
      ],
      bullets: [],
      details: [],
      notes: [],
    },
    {
      id: "xiriirka",
      heading: "Cidda lala xiriirayo iyo sharciga khuseeya",
      paragraphs: [
        "Mulkiilaha ama maamulaha adeegga: Shaxda Game PLC. Su'aalaha asturnaanta, codsiyada xogta, ama arrimaha shuruudahan u dir hi@shaxda.app.",
        "Shuruudahani meesha kama saarayaan xuquuq kasta oo khasab ah oo sharciga meesha aad joogto ku siinayo.",
      ],
      bullets: [],
      details: [],
      notes: [],
    },
  ],
} as const satisfies LegalPageContent;
