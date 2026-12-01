import type { Scene } from "@canonical/motion-control/cast";
import type { ProfileOptions } from "@canonical/motion-control/dom";
import { MotionScene } from "../MotionScene/index.js";
import TaskList, { type TaskListProps } from "./TaskList.js";

const TASKS = [
  "Buy tomatoes",
  "Call the plumber",
  "Renew the passport",
  "Water the plants",
  "Book the train",
  "Pay the rent",
];

/** The states of the task list a scene can show, by the name its steps call them. */
export const STATES: Record<string, TaskListProps> = {
  "list.rest": { tasks: TASKS, selected: 2 },
  "list.other": { tasks: TASKS, selected: 3 },
  "list.menu": { tasks: TASKS, selected: 2, menu: 2 },
  "list.long": {
    tasks: [...TASKS, ...TASKS.map((task) => `${task}, again`)],
    selected: 2,
  },
  "list.removed": {
    tasks: TASKS,
    removed: { at: 2, notice: "Removed “Renew the passport” · Undo" },
  },
  "list.typing": { tasks: TASKS, selected: 2, draft: "Fix the bike" },
  "list.added": { tasks: [...TASKS, "Fix the bike"], selected: 6 },
};

/** What the task list says about itself: where words are typed, what a slide carries, what rolls. */
export const PROFILE: ProfileOptions = {
  line: ".tasks-line input",
  slideTarget: (target) => target.closest<HTMLElement>(".tasks-row") ?? target,
  scroll: { touch: ".tasks-list", wheel: ".tasks-list" },
  stick: (rolling) => {
    const head = rolling.querySelector<HTMLElement>(".tasks-head");
    return head ? { box: rolling, head } : undefined;
  },
};

/** Sliding a task away: a short scene of one gesture. */
export const REMOVE: Scene = {
  id: "remove",
  title: "Sliding a task away",
  steps: [
    { frame: "list.rest", hold: 900, say: "Task 3 is selected." },
    {
      do: "slide",
      on: ".tasks-row.on",
      to: "end",
      depth: "deep",
      say: "A slide all the way to the end.",
    },
    { frame: "list.removed", hold: 1800, say: "Removed, with the way back." },
  ],
};

/** Adding a task: a clip in three chapters, whose first step can wait for the reader. */
export const ADD: Scene = {
  id: "add",
  title: "Adding a task",
  clip: true,
  about: { kind: "journey", name: "planner" },
  steps: [
    { frame: "list.rest", hold: 900, chapter: "Start", say: "At rest." },
    {
      do: "tap",
      on: ".tasks-line",
      practice: true,
      say: "A tap on the line.",
    },
    {
      frame: "list.typing",
      type: true,
      hold: 600,
      chapter: "Write",
      say: "The words arrive in the line.",
    },
    { do: "key", k: "Enter", say: "Enter adds it." },
    {
      frame: "list.added",
      hold: 2000,
      chapter: "Done",
      say: "The new task, selected.",
    },
  ],
};

const REST = { frame: "list.rest", hold: 900 } as const;

/** One short scene per kind of interaction, by the name of the interaction. */
export const INTERACTIONS: Record<string, Scene> = {
  tap: {
    id: "tap",
    title: "Tap",
    steps: [
      { ...REST, say: "Task 3 is selected." },
      {
        do: "tap",
        on: ".tasks-item:nth-of-type(4) .tasks-row",
        say: "A tap on task 4.",
      },
      { frame: "list.other", hold: 1500, say: "Task 4 is selected." },
    ],
  },
  hold: {
    id: "hold",
    title: "Hold",
    steps: [
      { ...REST, say: "At rest." },
      {
        do: "hold",
        on: ".tasks-row.on",
        say: "A finger that stays; the ring fills.",
      },
      { frame: "list.menu", hold: 1200, say: "The task's menu opens." },
      { do: "tap", on: ".tasks-remove", say: "A tap on Remove." },
      { frame: "list.removed", hold: 1500, say: "Removed, with the way back." },
    ],
  },
  slide: {
    id: "slide",
    title: "Slide",
    steps: [
      { ...REST, say: "At rest." },
      {
        do: "slide",
        on: ".tasks-row.on",
        to: "start",
        say: "A short slide towards the start.",
      },
      { frame: "list.rest", hold: 700, say: "The row comes back." },
      {
        do: "slide",
        on: ".tasks-row.on",
        to: "end",
        depth: "deep",
        say: "A slide all the way to the end.",
      },
      { frame: "list.removed", hold: 1500, say: "Removed." },
    ],
  },
  drag: {
    id: "drag",
    title: "Scroll by touch",
    steps: [
      { frame: "list.long", hold: 900, say: "A list longer than the screen." },
      { do: "drag", dy: -150, say: "A finger moves up; the heading stays." },
      { frame: "list.long", hold: 900, say: "Back at the top." },
    ],
  },
  move: {
    id: "move",
    title: "Pointer",
    device: "wide",
    steps: [
      { ...REST, say: "At rest." },
      {
        do: "move",
        on: ".tasks-item:nth-of-type(5) .tasks-row",
        say: "The pointer moves to task 5, which answers.",
      },
      { do: "wait", ms: 900, say: "It rests there." },
    ],
  },
  click: {
    id: "click",
    title: "Click",
    device: "wide",
    steps: [
      { ...REST, say: "Task 3 is selected." },
      {
        do: "click",
        on: ".tasks-item:nth-of-type(4) .tasks-row",
        say: "A click on task 4.",
      },
      { frame: "list.other", hold: 1500, say: "Task 4 is selected." },
    ],
  },
  wheel: {
    id: "wheel",
    title: "Wheel",
    device: "wide",
    steps: [
      { frame: "list.long", hold: 900, say: "A list longer than the screen." },
      { do: "move", on: ".tasks-list", at: [0.4, 0.4], say: "Over the list." },
      { do: "wheel", dy: -150, say: "The wheel turns; the heading stays." },
      { frame: "list.long", hold: 900, say: "Back at the top." },
    ],
  },
  key: {
    id: "key",
    title: "Key",
    steps: [
      { frame: "list.typing", hold: 900, say: "A task is written." },
      { do: "key", k: "Enter", say: "Enter adds it." },
      { frame: "list.added", hold: 1500, say: "Added." },
    ],
  },
  type: {
    id: "type",
    title: "Typing",
    steps: [
      { ...REST, say: "At rest." },
      { do: "tap", on: ".tasks-line", say: "A tap on the line." },
      { do: "type", text: "Fix the bike", say: "Letters arrive in the line." },
      { do: "wait", ms: 900, say: "Written." },
    ],
  },
  keys: {
    id: "keys",
    title: "Keys",
    steps: [
      { ...REST, say: "At rest." },
      { do: "tap", on: ".tasks-line", say: "A tap on the line." },
      { do: "type", text: "Fix the", say: "Letters arrive." },
      { do: "key", k: "Escape", ms: 900, say: "Escape leaves the line." },
      { frame: "list.rest", hold: 1200, say: "Nothing was added." },
    ],
  },
  typo: {
    id: "typo",
    title: "A typo fixed",
    steps: [
      { ...REST, say: "At rest." },
      { do: "tap", on: ".tasks-line", say: "A tap on the line." },
      { do: "type", text: "Fix the bikr", say: "Letters arrive, one wrong." },
      { do: "key", k: "Backspace", ms: 900, say: "Backspace takes it back." },
      { do: "type", text: "e", say: "The right one." },
      { do: "key", k: "Enter", ms: 900, say: "Enter adds it." },
      { frame: "list.added", hold: 1500, say: "Added, spelled right." },
    ],
  },
  wait: {
    id: "wait",
    title: "Wait",
    steps: [
      { ...REST, say: "At rest." },
      { do: "wait", ms: 1200, say: "Nothing is drawn while a scene waits." },
      { frame: "list.other", hold: 900, say: "Then the next frame." },
    ],
  },
};

/** A week of tasks, from choosing one to adding another: a clip long enough to have chapters worth going to. */
export const WEEK: Scene = {
  id: "week",
  title: "A week of tasks",
  clip: true,
  about: { kind: "journey", name: "planner" },
  steps: [
    {
      frame: "list.rest",
      hold: 1400,
      chapter: "Look",
      say: "The week's tasks. Task 3 is selected.",
    },
    {
      do: "tap",
      on: ".tasks-item:nth-of-type(4) .tasks-row",
      ms: 900,
      chapter: "Choose",
      say: "A tap on another task.",
    },
    { frame: "list.other", hold: 1600, say: "It is the selected one now." },
    {
      frame: "list.rest",
      hold: 1000,
      chapter: "Remove",
      say: "Back on task 3.",
    },
    {
      do: "hold",
      on: ".tasks-row.on",
      ms: 1300,
      say: "A finger that stays on it.",
    },
    { frame: "list.menu", hold: 1500, say: "Its menu opens." },
    { do: "tap", on: ".tasks-remove", ms: 900, say: "A tap on Remove." },
    { frame: "list.removed", hold: 2000, say: "Removed, with the way back." },
    { frame: "list.rest", hold: 1000, chapter: "Add", say: "Now a new task." },
    { do: "tap", on: ".tasks-line", ms: 900, say: "A tap on the line." },
    { frame: "list.typing", type: true, hold: 800, say: "The words arrive." },
    { do: "key", k: "Enter", ms: 900, say: "Enter adds it." },
    { frame: "list.added", hold: 2200, say: "The new task, selected." },
    {
      frame: "list.long",
      hold: 1400,
      chapter: "Browse",
      say: "Weeks later, the list is long.",
    },
    {
      do: "drag",
      dy: -150,
      ms: 1600,
      say: "A finger moves up; the heading stays.",
    },
    { frame: "list.long", hold: 1600, say: "And back to the top." },
  ],
};

/** The task list in each of its states, as the frames of a scene. */
export const frames = Object.entries(STATES).map(([name, state], index) => (
  <MotionScene.Frame key={name} name={name} code={`L${index + 1}`}>
    <TaskList {...state} />
  </MotionScene.Frame>
));
