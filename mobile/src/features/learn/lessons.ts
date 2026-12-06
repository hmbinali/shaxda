import { learnContentSo, messages } from "@shaxda/i18n";
import type { GameAction, GameState } from "@shaxda/game-engine";
import type { BoardProps } from "@/board";
import {
  blockedPlayerFixture,
  emptyBoardFixture,
  initialRemovalFixture,
  learningActionScripts,
  learningFixtures,
  noJarePlacementOrder,
} from "@shaxda/shared";

const { sections } = learnContentSo;
const phases = sections.find((s) => s.id === "wejiyada")!.subsections;
const movement = sections.find((s) => s.id === "dhaqdhaqaaqa")!;
const jare = sections.find((s) => s.id === "jare")!;
const irmaan = sections.find((s) => s.id === "irmaan")!;
const blocked = sections.find((s) => s.id === "xannibaad")!;
const repeated = learningActionScripts.repeatedJareIrmaan;
const instructions = messages.so.localGame.tabletop.instructions;

interface Lesson {
  id: string;
  title: string;
  explanation: string;
  initial: GameState;
  actions: readonly Exclude<GameAction, { type: "resign" }>[];
  jareAnnotation?: {
    step: number;
    context: NonNullable<BoardProps["jareContext"]>;
  };
}

export const lessons = [
  {
    id: "dhigis",
    title: messages.so.localGame.phases.placement,
    explanation: phases[0].paragraphs[0],
    initial: emptyBoardFixture,
    // Begin the same no-jare opening shown fully placed in the next lesson.
    actions: [
      { type: "place", player: "A", point: noJarePlacementOrder[0] },
      { type: "place", player: "B", point: noJarePlacementOrder[1] },
    ],
  },
  {
    id: "ka-saaris",
    title: messages.so.localGame.phases.initialRemoval,
    explanation: phases[1].paragraphs.join(" "),
    initial: initialRemovalFixture,
    actions: [
      { type: "removeInitial", player: "B", point: "O1" },
      { type: "removeInitial", player: "A", point: "O2" },
    ],
  },
  {
    id: "dhaqdhaqaaqa",
    title: movement.navLabel,
    explanation: movement.paragraphs[0],
    initial: learningFixtures.legalMovement,
    actions: [{ type: "move", player: "A", from: "O1", to: "O2" }],
  },
  {
    id: "jare",
    title: jare.navLabel,
    explanation: jare.paragraphs[0],
    initial: repeated.initialState,
    actions: [repeated.actions[0]],
  },
  {
    id: "qabasho",
    title: messages.so.localGame.phases.capture,
    explanation: jare.subsections[0].paragraphs[0],
    initial: learningFixtures.repeatedJareFormed,
    actions: [repeated.actions[1]],
  },
  {
    id: "jare-soo-noqda",
    title: jare.subsections[1].heading,
    explanation: jare.subsections[1].paragraphs[0],
    initial: repeated.initialState,
    actions: repeated.actions,
    // The first closure is an ordinary jare. The final move reforms it.
    jareAnnotation: {
      step: repeated.actions.length,
      context: "repeatedJare",
    },
  },
  {
    id: "irmaan",
    title: irmaan.navLabel,
    explanation: irmaan.paragraphs[0],
    initial: learningFixtures.repeatedJareOpened,
    // The protected line closes again on the second action.
    jareAnnotation: { step: 2, context: "irmaan" },
    actions: [
      repeated.actions[4],
      repeated.actions[5],
      { type: "capture", player: "A", point: "M5" },
    ],
  },
  {
    id: "xannibaad",
    title: blocked.navLabel,
    explanation: blocked.paragraphs[0],
    initial: blockedPlayerFixture,
    actions: [
      { type: "move", player: "A", from: "O2", to: "O3" },
      { type: "move", player: "B", from: "O1", to: "O2" },
    ],
  },
] as const satisfies readonly Lesson[];

export type LessonId = (typeof lessons)[number]["id"];
export type GuidedLesson = Lesson & { id: LessonId };

export const actionInstructions = {
  place: instructions.place,
  removeInitial: instructions.remove,
  move: instructions.move,
  capture: instructions.capture,
} as const;
