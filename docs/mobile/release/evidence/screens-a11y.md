# Evidence: screen accessibility and the iOS share image

Date: 2026-12-08. Branch `claude/screens-a11y-42f132`.

Scope: every app screen except the board itself (`src/features/local/`
belongs to the board-quality pass). That is Ciyaar, Darajo, Adiga, learn and
lessons, online lobby and room, result, quick match, history, match, replay,
profile, account, avatar, deletion, collection, login and register.

## How it was checked

| Check            | Method                                                                                                                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roles and labels | A script walked every `Pressable`, `Link`, `Switch` and `TextInput` in `src/features` (minus `local/`), `src/home` and `app/`, and flagged any without a role, or an input without `accessibilityLabel`. Labels were read against `packages/i18n`. |
| Text at 200%     | iOS simulator (iPhone, iOS 26.5) with Dynamic Type at `accessibility-large`, which React Native scales by about 2.14. Each reachable screen was opened by deep link and scrolled. The rest were reviewed in code.                                  |
| Tap targets      | Every pressable's style was traced to its `minHeight`, or to padding plus line height where there is none.                                                                                                                                         |
| Safe areas       | Each route was traced to its container: the tab layout `SafeAreaView`, or a `ScrollView` under the native stack header.                                                                                                                            |
| Contrast         | WCAG 2.x ratios computed for every text colour against every background it sits on, using the theme tokens in `mobile/src/theme/colors.ts`, the hard-coded collection colours and the shared avatar palette.                                       |

## Results

### Roles and labels: pass

- Every `Pressable` has `accessibilityRole` (button, link, radio, checkbox or
  tab) and a Somali label or visible Somali text.
- Expo Router `Link`s all use `asChild` around a labelled `Pressable`.
- The two Adiga switches and all three text inputs carry
  `accessibilityLabel`. React Native gives them their role.
- Headings use the header role. The rating chart is one image element with a
  composed Somali label. Decorative boards, stones and hint dots are hidden.

### Text at 200%: pass where seen, code review elsewhere

Seen at `accessibility-large`, with nothing clipped or overlapping and
everything reachable by scrolling:

- Ciyaar (home)
- Darajo
- Adiga (signed out)
- learn index
- the dhigis lesson
- online lobby
- quick match (signed out)
- login
- collection

Reviewed in code because they need an account or a live room: register,
account, avatar, deletion, history, match, replay, profile, room and result.
No screen sets `numberOfLines`, `adjustsFontSizeToFit` or
`maxFontSizeMultiplier`. Rows wrap with `flexWrap` or stack. The only fixed
sizes are decorative: avatars 36 pt, hint dots, the lock icon, and the
104 pt rating chart, which holds no text.

Native stack header titles stay at system size. That is iOS behaviour, not
app code.

### Tap targets: pass

| Control                                           | Minimum height                        |
| ------------------------------------------------- | ------------------------------------- |
| Online and result actions (`online/controls.tsx`) | 44 pt                                 |
| Records buttons and nav links (`records/ui.tsx`)  | 44 pt                                 |
| Account buttons and radios                        | 50 pt                                 |
| Adiga rows                                        | 50 pt                                 |
| Quick match search button                         | 54 pt                                 |
| Home mode rows and quick-match hero               | 68 pt and 118 pt                      |
| Lesson buttons                                    | 48 pt                                 |
| Collection items and actions                      | 44 pt                                 |
| Collection entry row                              | 14 pt padding × 2 + text, about 50 pt |
| Text inputs                                       | 48 pt                                 |
| Tabs                                              | 60 pt                                 |

### Safe areas: one fix

- Tab screens sit in a `SafeAreaView`, top, left and right, and the tab bar
  takes the bottom.
- Pushed screens use the native header. On iOS, `contentInsetAdjustmentBehavior="automatic"`
  adds the home-indicator inset.
- **Fixed:** that prop is iOS-only. Android draws edge to edge, so the last
  control of a pushed screen could end under the 3-button navigation bar,
  which is 48 dp against 16–24 pt of content padding.
- `src/features/BottomInset.tsx` now ends every scroll container with a spacer
  of the bottom safe-area inset, on Android only. It is used in the records and
  account pages, lesson, learn index, collection, quick match, lobby and room.
  Jest covers Android, iOS and no provider.
- The Darajo tab also uses the records page, so on Android it gains the same
  small spacer below its list. That costs some empty space, nothing more.

### Contrast: one fix

| Text on background                            | Ratio                     | Result                    |
| --------------------------------------------- | ------------------------- | ------------------------- |
| ink on paper / white / cream / maple          | 15.8 / 16.7 / 14.9 / 11.5 | pass                      |
| umber (muted) on paper / white / cream        | 5.9 / 6.2 / 5.5           | pass                      |
| clay (danger) on paper / white / cream        | 5.0 / 5.3 / 4.8           | pass                      |
| paper / white on walnut (primary buttons)     | 13.7 / 14.5               | pass                      |
| honey on walnut                               | 7.9                       | pass                      |
| collection: #7A4E08 on #FAE9C4 / #F8E0A8      | 6.0 / 5.6                 | pass                      |
| collection: umber on #F8E0A8 / #FEF6E2        | 4.8 / 5.8                 | pass                      |
| collection link #155B9B on paper / white      | 6.6 / 7.0                 | pass                      |
| white initial on each of the 8 avatar colours | 5.5 to 15.5               | pass                      |
| dimmed disabled action (opacity 0.55)         | about 3.4                 | exempt: disabled controls |
| lobby placeholders (system grey)              | about 1.8                 | **fixed**                 |

The lobby's name and room-code placeholders used the platform's light grey.
They now use `theme.colors.textMuted` (umber, 5.5:1 on cream). A lobby test
asserts it. The fix names a semantic token rather than a colour, so it
holds when the palette changes.

These ratios describe today's palette. The founder plans a redesign before
release, so no colour was retuned here. Re-run the check against the new
tokens once the redesign lands.

## Privacy and terms links (Apple 5.1.1(i))

Adiga now ends with two link rows, shown signed out and signed in:

- Siyaasadda asturnaanta opens `siteOrigin() + "/legal"`.
- Shuruudaha isticmaalka opens `siteOrigin() + "/legal#shuruudaha"`.

Both open with `expo-web-browser` and carry the link role plus a Somali hint
that they open in the browser. The copy is in `packages/i18n/src/app-legal.ts`,
flagged for translation review. A jest test covers both rows in both account
states.

## iOS share image: not an app bug

Report: sharing the result PNG to Preview from the share sheet opens Preview
with no image. Android works.

Findings on the `shaxda-screens` simulator (iOS 26.5):

1. The app writes a valid PNG to the cache and hands its `file://` URL to
   `expo-sharing`, which presents `UIActivityViewController`. The file still
   exists while the sheet is up, because the cache copy is deleted only after
   `shareAsync` resolves on dismissal. A speculative fix that delayed the
   delete changed nothing and was reverted.
2. Choosing Preview copies the file into Preview's `Documents/Inbox`. The
   simulator log then shows Preview's document import failing,
   `revealDocumentAtURL encountered an error` and
   `performDocumentImport … failed`. Preview opens empty.
3. The same PNG shared from **Apple Photos** to Preview fails the same way,
   with the same log lines. The cause is outside the app.
4. The imported files do appear in Preview's own document list with correct
   thumbnails, so the PNG itself is fine.

A likely contributor: `shaxda-screens` is a clone, and its Preview Inbox
paths still point at the source simulator's data directories. Other cloned
simulators may share this hazard.

No app change was made for this. Verify on a real iPhone, or on a fresh
simulator that is not a clone, before treating it as closed.

## Not verified

- The legal pages loading: on the simulator both rows render signed out and
  the terms row opens the in-app Safari sheet at the dev site origin, but no web
  server was running, so the page itself did not load.
- Android, visually: no emulator run. The bottom-inset fix is unit-tested
  only.
- A full VoiceOver or TalkBack walk-through. Roles and labels were checked in
  code and by test, not by ear.
- The signed-in and live-room screens at 200% on a device. Code review only.
- Preview opening the shared image on a real device or a non-cloned
  simulator.
- The online sheet's bottom padding (36 pt) under the Android 3-button bar.
