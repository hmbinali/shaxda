// Builds the Somali review CSV + Markdown from strings.json.
import fs from "node:fs";
const [, , inJson, outDir] = process.argv;
const d = JSON.parse(fs.readFileSync(inJson, "utf8"));

// ---- learn content: exact paths used by lessons (broad .find() refs) ----
const learnUsed = new Map(
  Object.entries({
    "learnContentSo.title": [
      "mobile/app/learn/index.tsx",
      "mobile/src/features/learn/TutorialOffer.tsx",
    ],
    "learnContentSo.description": ["mobile/app/learn/index.tsx"],
    "learnContentSo.navigationLabel": [
      "mobile/app/learn/index.tsx",
      "mobile/src/features/learn/LessonScreen.tsx",
    ],
    "learnContentSo.sections[1].subsections[0].paragraphs[0]": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[2].navLabel": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[2].paragraphs[0]": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[3].navLabel": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[3].paragraphs[0]": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[3].subsections[0].paragraphs[0]": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[3].subsections[1].heading": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[3].subsections[1].paragraphs[0]": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[4].navLabel": [
      "mobile/src/features/learn/lessons.ts",
      "mobile/src/board/accessibility.ts",
    ],
    "learnContentSo.sections[4].paragraphs[0]": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[5].navLabel": [
      "mobile/src/features/learn/lessons.ts",
    ],
    "learnContentSo.sections[5].paragraphs[0]": [
      "mobile/src/features/learn/lessons.ts",
    ],
  }),
);
for (const l of d.leaves) {
  if (l.key.startsWith("learnContentSo")) {
    l.web = true;
    if (
      /^learnContentSo\.sections\[1\]\.subsections\[1\]\.paragraphs\[\d+\]$/.test(
        l.key,
      )
    )
      l.mobileFiles = ["mobile/src/features/learn/lessons.ts"];
    else l.mobileFiles = learnUsed.get(l.key) ?? [];
  }
  if (l.key.startsWith("legalContentSo")) l.web = true;
  if (l.key.startsWith("dates:")) {
    l.web = true;
    l.mobileFiles =
      l.value === "local" ? [] : ["mobile/src/features/records/format.ts"];
    if (l.value === "local") l.skip = true;
  }
  if (
    l.key.endsWith(".id") ||
    l.key.endsWith(".path") ||
    /\.sections\[\d+\]\.id$/.test(l.key)
  )
    l.skip = true; // anchors/ids
}

// ---- screen groups ----
const groups = [
  [
    "home",
    "Ciyaar tab — home screen",
    "The first tab. Play-mode cards (friend, shared device, computer), the tutorial offer, and links to lessons.",
    [/src\/home\/HomeScreen/, /src\/home\/copy/, /learn\/TutorialOffer/],
  ],
  [
    "local",
    "Local game and AI game",
    "Two players on one phone, or one player against the computer (easy/hard). Controls, turn banners, player rails, prompts, results.",
    [/app\/local\//, /features\/local\//],
  ],
  [
    "board",
    "Board (shared by every game screen)",
    "The Shaxda board itself: accessibility labels and hints read by VoiceOver/TalkBack, jare and irmaan cues. Shown in local, AI, online, lessons and replay.",
    [/src\/board\//],
  ],
  [
    "learn",
    "Learn — lesson list and lessons",
    "The lesson list and each interactive lesson (placement, removal, movement, jare, irmaan, blocked player). Long lesson text comes from the /learn page content.",
    [
      /app\/learn\//,
      /features\/learn\/LessonScreen/,
      /features\/learn\/lessons/,
    ],
  ],
  [
    "online",
    "Online invite play — lobby, room, result",
    "Create a room or join with a code, Turnstile check, waiting room, rated-play consent (Tartan vs Saaxiibtinimo), the live game, rematch, the result card and sharing.",
    [/features\/online\//, /features\/share\/ResultShareCard/, /net\/invite/],
  ],
  [
    "moderation",
    "Report and block a player",
    "Report and block sheets under the opponent in an online room and on another player's profile, the hidden-name label for blocked players, the email-report fallback, and the terms line above the guest name and the registration username. New for UGC safety.",
    [/features\/moderation\//],
  ],
  [
    "quickmatch",
    "Quick match (Kulan degdeg ah)",
    "Searching for a rated opponent, cancel, notices and errors.",
    [/app\/quickmatch/, /features\/quickmatch\//],
  ],
  [
    "account",
    "Sign in, register, account settings, avatar, delete account",
    "Google/Apple sign-in, choosing a username, changing username/avatar, signing out, requesting and cancelling account deletion.",
    [/features\/account\//, /auth\//],
  ],
  [
    "adiga",
    "Adiga tab — me, settings, share profile",
    "The third tab: your profile summary, level and Dhibco, sound/haptics switches, tutorial replay, share-profile card.",
    [
      /home\/AdigaScreen/,
      /collection\/CollectionEntry/,
      /share\/ProfileShareCard/,
    ],
  ],
  [
    "collection",
    "Collection — boards and stones",
    "Unlocking and equipping board and stone styles with levels and Dhibco.",
    [/app\/account\/collection/, /collection\/CollectionScreen/],
  ],
  [
    "history",
    "My games (history)",
    "The signed-in player's list of saved games.",
    [/records\/HistoryScreen/],
  ],
  [
    "match",
    "Match detail and replay",
    "One saved game: result, statistics, and the step-by-step replay with controls.",
    [
      /app\/match\//,
      /records\/MatchScreen/,
      /records\/ReplayScreen/,
      /records\/StatsPanel/,
    ],
  ],
  [
    "leaderboard",
    "Leaderboard (Darajo tab)",
    "The ranked list, the player's own rank, and the active-players board.",
    [/records\/LeaderboardScreen/],
  ],
  [
    "profile",
    "Public player profile",
    "Another player's public page: rating overview, rated games, statistics, head-to-head, rating history chart.",
    [/records\/ProfileScreen/, /records\/RatingChart/],
  ],
  [
    "records",
    "Shared record labels (dates, durations, rated status)",
    "Small labels reused across history, match, leaderboard and profile: dates, durations, outcomes, rated/friendly status.",
    [/records\/ui/, /records\/format/, /rated-label/],
  ],
  [
    "share",
    "Share images",
    "Text drawn into the PNG images shared from the result and the profile.",
    [/share\/shareCard/, /share\/useSharePng/],
  ],
  [
    "nav",
    "Navigation titles and tab names",
    "Screen titles in the top bar, the three tab names, and the not-found screen.",
    [
      /navigation\/titles/,
      /ui\/StubScreen/,
      /app\/\+not-found/,
      /app\/_layout/,
      /\(tabs\)\/_layout/,
    ],
  ],
];
const groupOf = (f) =>
  groups.find((g) => g[3].some((re) => re.test(f)))?.[0] ?? "other";
const groupIdx = Object.fromEntries(groups.map((g, i) => [g[0], i]));
groupIdx.other = 99;

// ---- literal allowlist: the mobile literals a user sees ----
const litKeep = (l) =>
  /home\/copy\.ts|navigation\/titles\.ts|ui\/StubScreen/.test(l.file) ||
  (/board\/accessibility\.ts/.test(l.file) && l.value.includes("copy.")) ||
  (/LessonScreen\.tsx/.test(l.file) && l.value.includes("retry")) ||
  /records\/format\.ts/.test(l.file) ||
  (/account\/controls\.tsx/.test(l.file) && l.value.includes("UTC")) ||
  (/share\/(ProfileShareCard|ResultShareCard|shareCard)\.tsx/.test(l.file) &&
    /@|shaxda\.app/.test(l.value)) ||
  (/app\/learn\/index\.tsx/.test(l.file) && l.value.includes("·"));
const litContext = (l) => {
  if (/home\/copy/.test(l.file))
    return (
      "Home/Adiga card subtitle or action (homeCopy." +
      l.ctx.replace("field ", "") +
      ")"
    );
  if (/titles/.test(l.file))
    return "Top-bar screen title for route " + l.ctx.replace("field ", "");
  if (/StubScreen/.test(l.file))
    return "Status line on a placeholder screen (shown on the not-found screen)";
  if (/accessibility/.test(l.file))
    return "Screen-reader sentence built from i18n parts (punctuation and order are in code)";
  if (/LessonScreen/.test(l.file))
    return "Screen-reader/hint sentence after a wrong move in a lesson (built in code)";
  if (/format/.test(l.file))
    return "Duration text built in code: number + unit words from i18n";
  if (/controls/.test(l.file))
    return "Timestamp suffix on deletion receipt (Latin 'UTC')";
  if (/share/.test(l.file))
    return "Text drawn on the share image (username handle or profile link)";
  if (/learn\/index/.test(l.file))
    return "Lesson row: title · 'completed' marker";
  return l.ctx;
};

// ---- rows ----
const humanKey = (k) =>
  k
    .replace(/^messages\.so\./, "")
    .replace(/^siteContent\.so\./, "site.")
    .replace(/^records:/, "records.")
    .replace(/^quick-match:/, "")
    .replace(/^moderation:/, "moderation.")
    .replace(/^dates:.*/, "dates (month names, UTC)");
const placeholders = (v) =>
  [
    ...new Set([
      ...(v.match(/\{[a-zA-Z]+\}/g) ?? []),
      ...(v.match(/\$\{[^}]+\}/g) ?? []),
    ]),
  ].join(" ");
const short = (f) =>
  f.replace(/^mobile\//, "").replace(/^packages\/i18n\/src\//, "i18n/");
const rows = [];
for (const l of d.leaves) {
  if (l.skip) continue;
  const files = l.mobileFiles;
  const gs = [...new Set(files.map(groupOf))].sort(
    (a, b) => groupIdx[a] - groupIdx[b],
  );
  rows.push({
    screen: gs[0] ?? "web",
    also: gs.slice(1),
    source: `${l.file}:${l.line}`,
    key: humanKey(l.key),
    somali: l.value,
    usedIn: files.map(short).join("; "),
    app: files.length > 0,
    newForApp: files.length > 0 && !l.web,
    review: l.review,
    kind: "i18n",
  });
}
for (const l of d.lits.filter(litKeep)) {
  const g = groupOf(l.file);
  rows.push({
    screen: g,
    also: /home\/copy/.test(l.file) ? ["adiga"] : [],
    source: `${l.file}:${l.line}`,
    key: "(literal in app code)",
    somali: l.value,
    usedIn: short(l.file),
    app: true,
    newForApp: true,
    review: /home\/copy|titles|StubScreen/.test(l.file),
    kind: "literal",
    ctx: litContext(l),
  });
}
const contextFor = (r) => {
  if (r.ctx) return r.ctx;
  const parts = [`Key ${r.key}`];
  if (r.usedIn) parts.push(`used in ${r.usedIn}`);
  else parts.push("website only");
  const ph = placeholders(r.somali);
  if (ph)
    parts.push(
      `placeholders ${ph} are filled in by the app; keep them unchanged`,
    );
  return parts.join(" · ");
};
const order = (r) => (r.app ? (groupIdx[r.screen] ?? 98) : 200);
rows.sort(
  (a, b) =>
    order(a) - order(b) || a.key.localeCompare(b.key, "en", { numeric: true }),
);
let n = 0;
for (const r of rows) r.id = (r.app ? "A" : "W") + String(++n).padStart(4, "0");

// ---- CSV ----
const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const screenName = (k) =>
  groups.find((g) => g[0] === k)?.[1] ??
  (k === "web" ? "Website only (not shown in the app)" : k);
const header = [
  "id",
  "screen",
  "also_shown_in",
  "current_somali",
  "context",
  "source_file",
  "new_for_app",
  "marked_for_review",
  "shown_in_app",
  "reviewer_verdict (OK / CHANGE / QUERY)",
  "suggested_somali",
  "reviewer_note",
];
const csv = [header.join(",")];
for (const r of rows)
  csv.push(
    [
      r.id,
      screenName(r.screen),
      r.also.map(screenName).join("; "),
      r.somali,
      contextFor(r),
      r.source,
      r.newForApp ? "yes" : "no",
      r.review ? "yes" : "no",
      r.app ? "yes" : "no",
      "",
      "",
      "",
    ]
      .map(csvCell)
      .join(","),
  );
fs.writeFileSync(
  `${outDir}/somali-ui-review.csv`,
  "﻿" + csv.join("\r\n") + "\r\n",
);

// ---- Markdown ----
const md = [];
const appRows = rows.filter((r) => r.app);
const mdCell = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const stats = {
  app: appRows.length,
  newApp: appRows.filter((r) => r.newForApp).length,
  review: appRows.filter((r) => r.review).length,
  literal: appRows.filter((r) => r.kind === "literal").length,
  web: rows.length - appRows.length,
};
md.push(
  `<!-- Generated from packages/i18n and mobile/ at ${process.env.GIT_SHA}. Regenerate rather than hand-edit the tables. -->`,
);
md.push("# Somali UI review sheet — Shaxda app");
md.push("");
md.push(
  `Every Somali string the app shows: **${stats.app} strings** in ${groups.length} screen groups. **${stats.newApp}** are new for the app (not on the website), **${stats.review}** carry a \`TODO(translation-review)\` marker in the code, and **${stats.literal}** are written directly in app code rather than in \`packages/i18n\`.`,
);
md.push("");
md.push(
  "> **The app will be redesigned before release (founder decision, 2026-12-08).** Screens, labels and some sentences may change, and new ones will be added. Most of these strings will survive: game terms, rules, lessons, errors and account wording. Review them now. For screen titles, home-screen cards and the Adiga tab, a quick pass is enough. Those will be sent again once the new design's copy is final. Any ad-related copy will also come later.",
);
md.push("");
md.push("## How to review");
md.push("");
md.push(
  "1. Work in `somali-ui-review.csv` (opens in Excel, Numbers or Google Sheets). This page has the same rows, grouped by screen, for reading.",
);
md.push(
  "2. For each row write `OK`, `CHANGE` or `QUERY` in **reviewer_verdict**. For `CHANGE`, put the corrected Somali in **suggested_somali**. Use **reviewer_note** for anything else (tone, a better term, a question).",
);
md.push(
  "3. Start with rows marked **New** and **Review**: the website strings have already been read by players; these have not.",
);
md.push(
  "4. Keep anything in braces exactly as it is, such as `{name}` or `${minutes}`: the app replaces it with a name or number. Move it within the sentence if Somali word order needs it.",
);
md.push(
  "5. Keep the game terms *shaxda*, *jare*, *irmaan*, *Dhibco*, *Tartan* and *Saaxiibtinimo* unless you are sure the community uses another word.",
);
md.push(
  "6. Screen-reader rows (Board group) are read aloud by VoiceOver and TalkBack. Check they sound natural when spoken.",
);
md.push("");
md.push(
  "Columns: **ID** (quote it when sending corrections) · **Somali** (current text) · **Context** (where it appears and what it is) · **Flags**: `New` = new for the app, `Review` = marked for translation review in code, `Code` = written in app code. The last column is for your correction.",
);
md.push("");
md.push(
  `The CSV also lists ${stats.web} website-only strings (shown_in_app = no; IDs start with W). They are not in the app and can wait. The legal page copy is reviewed separately in \`legal/legal-copy-gloss.md\`.`,
);
md.push("");
md.push("## Screens");
md.push("");
for (const g of groups) {
  const c = appRows.filter((r) => r.screen === g[0]).length;
  if (c)
    md.push(
      `- [${g[1]}](#${g[1]
        .toLowerCase()
        .replace(/[^a-z0-9 -]/g, "")
        .trim()
        .replace(/ /g, "-")}) — ${c}`,
    );
}
md.push("");
for (const g of groups) {
  const rs = appRows.filter((r) => r.screen === g[0]);
  if (!rs.length) continue;
  md.push(`## ${g[1]}`);
  md.push("");
  md.push(g[2]);
  md.push("");
  md.push("| ID | Somali | Context | Flags | Correction |");
  md.push("| --- | --- | --- | --- | --- |");
  for (const r of rs) {
    const flags = [
      r.newForApp && "New",
      r.review && "Review",
      r.kind === "literal" && "Code",
    ]
      .filter(Boolean)
      .join(" ");
    let ctx = r.ctx ?? `\`${r.key}\``;
    if (!r.ctx && r.also.length)
      ctx += ` · also: ${r.also
        .map(
          (a) =>
            groups
              .find((x) => x[0] === a)?.[1]
              .split(" — ")[0]
              .split(" (")[0],
        )
        .join(", ")}`;
    const ph = placeholders(r.somali);
    if (ph && !r.ctx) ctx += ` · keep ${ph}`;
    md.push(`| ${r.id} | ${mdCell(r.somali)} | ${mdCell(ctx)} | ${flags} | |`);
  }
  md.push("");
}
fs.writeFileSync(`${outDir}/somali-ui-review.md`, md.join("\n"));
console.log(stats, "rows", rows.length);
const other = appRows.filter((r) => r.screen === "other");
if (other.length)
  console.log(
    "OTHER",
    other.map((r) => r.usedIn),
  );
