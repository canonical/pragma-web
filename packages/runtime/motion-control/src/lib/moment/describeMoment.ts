import {
  type ActionStep,
  type FrameStep,
  measureTyping,
  type Step,
} from "../cast/index.js";
import { findKeyframe } from "../timeline/index.js";
import {
  CLICK_PRESS,
  CUT_FADE,
  DEFAULT_SCROLL,
  ERASING_KEYS,
  KEY_DOWN,
  KEY_ERASES,
  KEY_UP,
  PATTERN_FADE,
  SETTLED,
  TAP_PRESS,
} from "./constants.js";
import describeAction from "./describeAction.js";
import describeKeyRun from "./describeKeyRun.js";
import easeInOut from "./easeInOut.js";
import resolveStates from "./resolveStates.js";
import takeSpan from "./takeSpan.js";
import type {
  Effect,
  Moment,
  MomentContext,
  Sprite,
  Strip,
  Typing,
} from "./types.js";

type Point = { x: number; y: number };
/** What one step adds to a moment. */
interface Drawn {
  sprites: Sprite[];
  effects: Effect[];
  typing?: Typing;
}

const isFrameStep = (step: Step): step is FrameStep => "frame" in step;
const isDrawn = (step: Step | undefined): step is ActionStep =>
  step !== undefined && !isFrameStep(step) && step.do !== "wait";
const usesMouse = (step: Step): step is ActionStep =>
  !isFrameStep(step) &&
  (step.do === "move" || step.do === "click" || step.do === "wheel");
const pad = (count: number): string => String(count).padStart(2, "0");

/** What a click or a tap has pressed, once it has pressed it and until the step ends. */
const pressedBy = (step: Step, progress: number): string | undefined => {
  if (isFrameStep(step) || step.on === undefined) return undefined;
  if (step.do === "click" && progress > CLICK_PRESS) return step.on;
  if (step.do === "tap" && progress > TAP_PRESS) return step.on;
  return undefined;
};

/** Whether a step is a key that takes back the letter before the end of the line. */
const erases = (step: Step): boolean =>
  !isFrameStep(step) &&
  step.do === "key" &&
  ERASING_KEYS.includes((step.k ?? "").toLowerCase());

/**
 * What a step that is over did to the frame's line: the words it typed, the letter it took back, its key. The
 * steps between a frame and the step in view are all interactions, since a frame starts the next stretch.
 */
const leftInLine = (step: ActionStep): Typing[] => {
  if (step.do === "key") {
    const key = step.k ?? "";
    return [erases(step) ? { shown: 1, erase: 1, key } : { shown: 1, key }];
  }
  if (step.do !== "type") return [];
  return [
    { shown: 1, ...(step.text === undefined ? {} : { text: step.text }) },
  ];
};

/** Where the pointer rests before a step: where the last mouse step left it, or a corner of the screen. */
const restPointer = (
  steps: Step[],
  index: number,
  context: MomentContext,
): Point | undefined => {
  const last = steps
    .slice(0, index)
    .findLast(
      (earlier): earlier is ActionStep =>
        usesMouse(earlier) &&
        (earlier.do !== "wheel" || earlier.on !== undefined),
    );
  if (last === undefined && !usesMouse(steps[index] as Step)) return undefined;
  if (last !== undefined) {
    const { x, y } = context.measure(last);
    return { x, y };
  }
  const { width, height } = context.measure({});
  return { x: width * 0.8, y: height * 0.88 };
};

const drawTap = (
  step: ActionStep,
  progress: number,
  context: MomentContext,
): Drawn => {
  const { x, y } = context.measure(step);
  const arriving = takeSpan(progress, 0, 0.3);
  const down = progress > TAP_PRESS;
  const sprites: Sprite[] = [
    {
      kind: "touch",
      x,
      y,
      down,
      opacity: arriving * (1 - takeSpan(progress, 0.8, 1)),
      scale: 1.5 - 0.5 * arriving,
    },
  ];
  if (down) {
    const spread = takeSpan(progress, TAP_PRESS, 0.85);
    sprites.push({
      kind: "ring",
      x,
      y,
      small: false,
      opacity: 0.9 * (1 - spread),
      scale: 1 + 1.4 * spread,
    });
  }
  return { sprites, effects: [] };
};

const drawHold = (
  step: ActionStep,
  progress: number,
  context: MomentContext,
): Drawn => {
  const { x, y } = context.measure(step);
  const arc = takeSpan(progress, 0.05, 0.9) * 100;
  return {
    sprites: [{ kind: "touch", x, y, down: true, arc }],
    effects: [],
  };
};

const drawSlide = (
  step: ActionStep,
  progress: number,
  context: MomentContext,
): Drawn => {
  const place = context.measure(step);
  const leftwards = (step.to !== "end") !== context.rightToLeft;
  const deep = step.depth === "deep";
  const from = place.width * (leftwards ? 0.74 : 0.26);
  const reach = leftwards ? (deep ? 0.1 : 0.48) : deep ? 0.9 : 0.52;
  const eased = easeInOut(takeSpan(progress, 0.1, 0.82));
  const x = from + (place.width * reach - from) * eased;
  return {
    sprites: [
      {
        kind: "tail",
        x: Math.min(x, from),
        y: place.y,
        length: Math.abs(x - from),
        vertical: false,
        reverse: !leftwards,
      },
      {
        kind: "touch",
        x,
        y: place.y,
        down: true,
        opacity: takeSpan(progress, 0, 0.1),
      },
    ],
    effects: [
      {
        kind: "carry",
        aim: { on: step.on, at: step.at },
        dx: (x - from) * 0.85,
        ...(deep ? { opacity: 1 - 0.6 * eased } : {}),
      },
    ],
  };
};

const drawDrag = (
  step: ActionStep,
  progress: number,
  context: MomentContext,
): Drawn => {
  const place = context.measure(step, [0.6, 0.55]);
  const moved =
    (step.dy ?? DEFAULT_SCROLL) * easeInOut(takeSpan(progress, 0.1, 0.88));
  const y = place.y + moved;
  return {
    sprites: [
      {
        kind: "tail",
        x: place.x,
        y: Math.min(y, place.y),
        length: Math.abs(moved),
        vertical: true,
        reverse: moved > 0,
      },
      {
        kind: "touch",
        x: place.x,
        y,
        down: true,
        opacity: takeSpan(progress, 0, 0.1),
      },
    ],
    effects: [
      { kind: "roll", selector: step.move ?? context.scroll.touch, dy: moved },
    ],
  };
};

/** Where the pointer is on its way from where it rested to a step's target. */
const movePointer = (
  step: ActionStep,
  progress: number,
  rest: Point,
  context: MomentContext,
): { pointer: Point; target: Point } => {
  const target = context.measure(step);
  const eased = easeInOut(progress);
  return {
    pointer: {
      x: rest.x + (target.x - rest.x) * eased,
      y: rest.y + (target.y - rest.y) * eased,
    },
    target,
  };
};

/** What a mouse step draws: the pointer where the step has taken it, and whatever the step adds. */
const drawMouse = (
  step: ActionStep,
  progress: number,
  rest: Point,
  context: MomentContext,
): Drawn => {
  if (step.do === "move") {
    const { pointer } = movePointer(step, progress, rest, context);
    return { sprites: [{ kind: "pointer", ...pointer }], effects: [] };
  }
  if (step.do === "click") {
    const { pointer, target } = movePointer(
      step,
      takeSpan(progress, 0, CLICK_PRESS),
      rest,
      context,
    );
    const sprites: Sprite[] = [{ kind: "pointer", ...pointer }];
    if (progress > CLICK_PRESS) {
      const spread = takeSpan(progress, CLICK_PRESS, 1);
      sprites.push({
        kind: "ring",
        x: target.x,
        y: target.y,
        small: true,
        opacity: 1 - spread,
        scale: 0.4 + 1.2 * spread,
      });
    }
    return { sprites, effects: [] };
  }
  const at = step.on ? context.measure(step, [0.45, 0.5]) : rest;
  const distance = step.dy ?? DEFAULT_SCROLL;
  const turn = ((progress * 3) % 1) * 8 - 4;
  return {
    sprites: [
      { kind: "pointer", x: at.x, y: at.y },
      {
        kind: "wheel",
        x: at.x + 24,
        y: at.y + 14,
        turn: distance < 0 ? -turn : turn,
      },
    ],
    effects: [
      {
        kind: "roll",
        selector: step.move ?? context.scroll.wheel,
        dy: distance * easeInOut(takeSpan(progress, 0.05, 0.9)),
      },
    ],
  };
};

const drawKey = (step: ActionStep, progress: number): Drawn => ({
  sprites: [
    {
      kind: "key",
      label: step.k ?? "",
      down: progress > KEY_DOWN && progress < KEY_UP,
      opacity: Math.min(
        takeSpan(progress, 0, 0.15),
        1 - takeSpan(progress, 0.85, 1),
      ),
    },
  ],
  effects: [],
});

/**
 * What an interaction that draws a symbol adds at a progress: the pointer where a mouse step has taken it, or
 * the symbol of a touch or a key beside the pointer at rest.
 */
const drawAction = (
  step: ActionStep,
  progress: number,
  rest: Point | undefined,
  context: MomentContext,
): Drawn => {
  if (step.do === "move" || step.do === "click" || step.do === "wheel") {
    return drawMouse(step, progress, rest as Point, context);
  }
  const touch =
    step.do === "tap"
      ? drawTap(step, progress, context)
      : step.do === "hold"
        ? drawHold(step, progress, context)
        : step.do === "slide"
          ? drawSlide(step, progress, context)
          : step.do === "drag"
            ? drawDrag(step, progress, context)
            : drawKey(step, progress);
  const resting: Sprite[] = rest ? [{ kind: "pointer", ...rest }] : [];
  return {
    sprites: [...resting, ...touch.sprites],
    effects: touch.effects,
  };
};

const readStrip = (
  index: number,
  elapsed: number,
  key: FrameStep,
  context: MomentContext,
): Strip => {
  const { steps, chapters } = context.timeline;
  const step = steps[index] as Step;
  const chapter = chapters.findLast((entry) => entry.index <= index);
  const caption = steps.slice(0, index + 1).findLast((earlier) => earlier.say);
  // The interaction's name stays while it happens, then fades quickly once its frame has come.
  const before = steps.at(index - 1);
  const fading = index > 0 && isFrameStep(step) && isDrawn(before);
  const named = isDrawn(step) ? step : fading ? before : undefined;
  return {
    ...context.label(key.frame),
    count: chapter?.name ?? `${pad(index + 1)} / ${pad(steps.length)}`,
    say: caption?.say ?? "",
    pattern: named ? describeAction(named) : "",
    patternOpacity:
      named === step ? 1 : fading ? 1 - takeSpan(elapsed, 0, PATTERN_FADE) : 0,
  };
};

/**
 * Describes one moment of a scene: the frame in view, the symbols over it, what the step changes in the frame,
 * what is hovered, pressed and focused, and what the panel reads.
 *
 * Nothing is drawn. The description is the same for the same step and progress, whatever was shown before,
 * which is what lets a scene be played, stepped and scrubbed by one routine, and drawn by more than one
 * renderer.
 *
 * @param index - The step.
 * @param progress - How far into it, from 0, its start, to 1, its end.
 * @param context - The scene laid out in time, and what the page says about where things are.
 * @returns The moment.
 */
export default function describeMoment(
  index: number,
  progress: number,
  context: MomentContext,
): Moment {
  const { timeline } = context;
  const step = timeline.steps[index] as Step;
  const keyIndex = findKeyframe(timeline, index);
  const key = timeline.steps[keyIndex] as FrameStep;
  const duration = timeline.durations[index] as number;
  const elapsed = progress * duration;
  // For a reader who asked for reduced motion, a step is shown as it ends: a cut to its end state.
  const reduced = context.reduced === true;
  const shown = reduced ? 1 : progress;
  const shownElapsed = shown * duration;
  const pressed = pressedBy(step, shown);
  const typing: Typing[] = [];
  // What was typed on this frame stays typed for the steps that follow, until the next frame: the words the
  // frame typed, those the steps after it typed, and less the letters a key took back.
  if (key.type && keyIndex !== index) typing.push({ shown: 1 });
  for (const earlier of timeline.steps.slice(keyIndex + 1, index)) {
    typing.push(...leftInLine(earlier as ActionStep));
  }
  if (erases(step) && shown > KEY_ERASES) typing.push({ shown: 1, erase: 1 });
  const rest = restPointer(timeline.steps, index, context);
  let drawn: Drawn = {
    sprites: rest ? [{ kind: "pointer", ...rest }] : [],
    effects: [],
  };
  let fade = 1;
  if (isFrameStep(step)) {
    if (step.type) {
      const lasting = measureTyping(step, timeline.chars[index]);
      typing.push({ shown: takeSpan(shownElapsed, 0, lasting) });
    }
    // The cut: the screen dips and comes back, so a reader sees the frame change. A frame of a movement drawn
    // as in-between frames comes in without it, and so does every frame under reduced motion.
    if (!reduced && step.cut !== "none") {
      fade = 0.55 + 0.45 * takeSpan(elapsed, 0, CUT_FADE);
    }
  } else if (step.do === "type") {
    typing.push({
      shown,
      ...(step.text === undefined ? {} : { text: step.text }),
    });
  } else if (step.do !== "wait") {
    // Under reduced motion the symbol stands still where it acts, and the frame shows what the step did.
    drawn = drawAction(
      step,
      reduced ? SETTLED[step.do] : progress,
      rest,
      context,
    );
    if (reduced) drawn.effects = drawAction(step, 1, rest, context).effects;
  }
  // Named keys pressed one after another stay a while as a run, so each can be read.
  const run = describeKeyRun(timeline, index, shownElapsed);
  return {
    index,
    progress,
    time: (timeline.starts[index] as number) + elapsed,
    frame: key.frame,
    fade,
    typing,
    sprites: [...drawn.sprites, ...(run === undefined ? [] : [run])],
    effects: drawn.effects,
    states: resolveStates(timeline.steps, index, shown),
    ...(pressed === undefined ? {} : { pressed }),
    strip: readStrip(index, shownElapsed, key, context),
  };
}
