import type { FrameStep } from "@canonical/motion-control/cast";
import {
  applyMoment,
  assertPresent,
  drawSprites,
  IN_VIEW,
  installStateRules,
  mergeProfile,
  NEAR,
  PRACTICE_AT,
  REDUCED_MOTION,
  readLayerBox,
  SPEEDS,
} from "@canonical/motion-control/dom";
import {
  describeMoment,
  type Measure,
  type Moment,
} from "@canonical/motion-control/moment";
import {
  advanceClock,
  buildTimeline,
  findKeyframe,
  stepKeyframe as findStep,
  locateTime,
  type Position,
  type Timeline,
} from "@canonical/motion-control/timeline";
import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Context from "../MotionProvider/Context.js";
import type { UseMotionProps, UseMotionResult } from "./types.js";

/** Finds a frame among the children of the screen by its name. */
const findFrame = (screen: HTMLElement, name: string): HTMLElement | null =>
  Array.from(screen.children).find(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.dataset.frame === name,
  ) ?? null;

/**
 * Watches for a screen to come near the viewport, once. Near is measured against the screen's own document:
 * against the browser's viewport, a scene in a frame of the page, as a story in Storybook's canvas, is cut off
 * at that frame's edge and comes near only once in view. A browser that cannot measure against a document
 * measures against its viewport.
 */
const watchNear = (
  screen: HTMLElement,
  onNear: () => void,
): IntersectionObserver => {
  const watch = (within: IntersectionObserverInit): IntersectionObserver => {
    const nearing = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        onNear();
        nearing.disconnect();
      },
      { ...within, rootMargin: NEAR },
    );
    return nearing;
  };
  let nearing: IntersectionObserver;
  try {
    nearing = watch({ root: screen.ownerDocument });
  } catch {
    nearing = watch({});
  }
  nearing.observe(screen);
  return nearing;
};

/**
 * Plays a scene over frames that are living parts of the page.
 *
 * The hook holds where the scene is and runs its clock. After every change of position it works out what the
 * scene shows there, makes the frame in view show it, and draws the symbols over it; before the next change it
 * takes everything it did to the frame back, because the frame is the application's own and is not drawn afresh.
 *
 * @param scene - The scene to play. Its first step must show a frame.
 * @param options - The application's profile, the speeds, whether to wait for the reader at steps marked for
 * practice, how keys are shown, whether to start by itself, whether to work only near the viewport, whether to
 * show each step as a cut for reduced motion, and what to call when the step changes or the scene ends.
 * @returns Refs for the screen and the layer, where the scene is, what it shows, and the ways to move it.
 */
const useMotion = (
  ...[scene, options = {}]: UseMotionProps
): UseMotionResult => {
  const screenRef = useRef<HTMLDivElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  // What a provider round the scene says, for what the scene itself leaves out.
  const defaults = useContext(Context);
  const profile = useMemo(
    () => mergeProfile(options.profile),
    [options.profile],
  );
  const speeds = useMemo(
    () =>
      [...new Set([1, ...(options.speeds ?? SPEEDS)])].sort(
        (one, other) => one - other,
      ),
    [options.speeds],
  );
  const { keys, outline } = options;
  const [timeline, setTimeline] = useState<Timeline>();
  const [position, setPosition] = useState<Position>({ index: 0, progress: 0 });
  const [moment, setMoment] = useState<Moment>();
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [awaiting, setAwaiting] = useState<number>();
  // The reader's choice, once made, wins over the application's and the cast's.
  const [chosen, setLoop] = useState<boolean>();
  const loop = chosen ?? options.loop ?? scene.loop !== false;
  const looping = useRef(loop);
  looping.current = loop;
  // What the clock reads between renders: the time, the speed, and the steps the reader has done this round.
  const clock = useRef(0);
  const pace = useRef(1);
  const practised = useRef(-1);
  // Whether the scene, playing once, has reached its end and still stands there.
  const ended = useRef(false);
  const callbacks = useRef(options);
  callbacks.current = options;
  // Near the viewport only, where the browser can say what is near it; everywhere at once otherwise. Until the
  // screen comes near, the frames show as they are and nothing is measured or described.
  const lazy =
    (defaults.forced.lazy ?? options.lazy ?? defaults.lazy) !== false &&
    typeof IntersectionObserver !== "undefined";
  const [near, setNear] = useState(false);
  // Once drawn, a scene stays drawn: watching the viewport again later does not lay it out afresh.
  const drawnOnce = useRef(false);
  const ready = drawnOnce.current || near || !lazy;
  drawnOnce.current = ready;
  // Whether the clock was stopped by the screen leaving the viewport, rather than by the reader.
  const suspended = useRef(false);
  const running = useRef(playing);
  running.current = playing;
  // For a reader who asked for reduced motion, every step is shown as a cut to its end state.
  const [prefersReduced] = useState(
    () =>
      typeof matchMedia === "function" && matchMedia(REDUCED_MOTION).matches,
  );
  const reduced =
    defaults.forced.reducedMotion ??
    options.reducedMotion ??
    defaults.reducedMotion ??
    prefersReduced;

  // The frame in view is known from the scene alone, so the first paint already shows the right one.
  // A scene starts with a frame, so every step has one before it.
  const frame = useMemo(
    () =>
      (
        scene.steps
          .slice(0, position.index + 1)
          .findLast((step) => "frame" in step) as FrameStep
      ).frame,
    [scene, position.index],
  );

  // How long typing lasts depends on the words a frame shows, and those are only on the page once it is drawn.
  useLayoutEffect(() => {
    if (!ready) return;
    const screen = assertPresent(screenRef.current, "the screen");
    installStateRules(screen.ownerDocument);
    setTimeline(
      buildTimeline(scene, (name) => {
        const line = findFrame(screen, name)?.querySelector<HTMLElement>(
          profile.line,
        );
        return line ? profile.readLine(line) : "";
      }),
    );
    clock.current = 0;
    practised.current = -1;
    ended.current = false;
    setPosition({ index: 0, progress: 0 });
  }, [scene, profile, ready]);

  // Draw the position: describe the moment, make the frame show it, draw the symbols. Undo it before the next.
  useLayoutEffect(() => {
    if (timeline === undefined) return;
    const screen = assertPresent(screenRef.current, "the screen");
    const layer = assertPresent(layerRef.current, "the layer");
    const { index, progress } = position;
    const key = timeline.steps[findKeyframe(timeline, index)] as FrameStep;
    const shown = findFrame(screen, key.frame) ?? screen;
    // Places are measured on the page and drawn in the layer, which a slide round the scene may scale.
    const measure: Measure = (aim, fallback = [0.5, 0.5]) => {
      const around = readLayerBox(layer);
      const target =
        (aim.on ? shown.querySelector<HTMLElement>(aim.on) : null) ?? shown;
      const box = target.getBoundingClientRect();
      const [fx, fy] = aim.at ?? fallback;
      return {
        x: (box.left - around.left + box.width * fx) / around.scale,
        y: (box.top - around.top + box.height * fy) / around.scale,
        width: around.width,
        height: around.height,
      };
    };
    const described = describeMoment(index, progress, {
      timeline,
      measure,
      rightToLeft: getComputedStyle(shown).direction === "rtl",
      scroll: profile.scroll,
      reduced,
      label: (name) => ({
        code: findFrame(screen, name)?.dataset.code ?? "",
        name,
      }),
    });
    const applied = applyMoment(shown, described, profile, outline);
    shown.style.opacity = String(described.fade);
    drawSprites(layer, described.sprites, {
      typing: applied.typing,
      strokes: applied.strokes,
      outlined: applied.outlined,
      keys,
      line: applied.line,
    });
    setMoment(described);
    return () => {
      applied.undo();
      shown.style.opacity = "";
    };
  }, [position, timeline, profile, keys, outline, reduced]);

  const step = position.index;
  useEffect(() => {
    callbacks.current.onStep?.(step);
  }, [step]);

  const show = useCallback(
    (time: number): void => {
      const laid = assertPresent(timeline, "the scene's timeline");
      const next = locateTime(laid, time);
      ended.current = false;
      clock.current =
        (laid.starts[next.index] as number) +
        next.progress * (laid.durations[next.index] as number);
      setPosition(next);
    },
    [timeline],
  );

  // The reader's play and pause are theirs: the viewport no longer starts the clock again after either.
  const pause = useCallback((): void => {
    suspended.current = false;
    setPlaying(false);
  }, []);
  const play = useCallback((): void => {
    suspended.current = false;
    setPlaying(true);
  }, []);
  const seek = useCallback(
    (time: number): void => {
      setAwaiting(undefined);
      show(time);
    },
    [show],
  );

  // The clock: one tick per painted frame of the page, for as long as the scene plays.
  useEffect(() => {
    if (!playing || timeline === undefined) return;
    let last = performance.now();
    let request = 0;
    const tick = (now: number): void => {
      const ticked = advanceClock(
        { ...timeline, loop: looping.current },
        clock.current,
        now - last,
        pace.current,
      );
      last = now;
      if (ticked.ended || ticked.looped) {
        practised.current = -1;
        callbacks.current.onEnd?.();
      }
      if (ticked.ended) {
        show(ticked.clock);
        ended.current = true;
        setPlaying(false);
        return;
      }
      // A step marked for practice waits for the reader: the scene stops where the symbol shows what to do.
      const { index } = locateTime(timeline, ticked.clock);
      const waits = timeline.steps[index];
      if (
        callbacks.current.practice &&
        waits !== undefined &&
        "do" in waits &&
        waits.practice &&
        index > practised.current
      ) {
        setAwaiting(index);
        setPlaying(false);
        clock.current =
          (timeline.starts[index] as number) +
          (timeline.durations[index] as number) * PRACTICE_AT;
        setPosition({ index, progress: PRACTICE_AT });
        return;
      }
      show(ticked.clock);
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [playing, timeline, show]);

  // The clock runs while the screen is in view: it starts by itself the first time, unless the application said
  // not to, and after that goes on only if leaving the viewport stopped it, so a scene the reader paused stays
  // paused. Without watching the viewport, it starts at once.
  // Whether the scene has taken its chance to start by itself. Only a scene that may start by itself takes it,
  // so one told to later, as a slide of a deck is when it comes up, starts then; and one told not to gets the
  // chance back, so the slide plays again when the deck comes back to it. A change of whether it watches the
  // viewport does not give it again.
  // As a provider that forces it says, else the scene's own option, else a provider's default.
  const autoPlay =
    (defaults.forced.autoPlay ?? options.autoPlay ?? defaults.autoPlay) !==
    false;
  const started = useRef(false);
  useEffect(() => {
    if (!autoPlay) started.current = false;
    // A scene that played once and still stands at its end starts from its beginning, so it plays again and
    // says it ended once, at its end.
    const start = (): void => {
      if (ended.current) {
        ended.current = false;
        clock.current = 0;
        setPosition({ index: 0, progress: 0 });
      }
      suspended.current = false;
      setPlaying(true);
    };
    if (!lazy) {
      if ((autoPlay && !started.current) || suspended.current) start();
      if (autoPlay) started.current = true;
      return;
    }
    const screen = assertPresent(screenRef.current, "the screen");
    const nearing = watchNear(screen, () => setNear(true));
    const watcher = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) {
          if (running.current) {
            suspended.current = true;
            setPlaying(false);
          }
          return;
        }
        if ((autoPlay && !started.current) || suspended.current) start();
        if (autoPlay) started.current = true;
      },
      { threshold: IN_VIEW },
    );
    watcher.observe(screen);
    return () => {
      nearing.disconnect();
      watcher.disconnect();
    };
  }, [lazy, autoPlay]);

  const stepKeyframe = useCallback(
    (direction: 1 | -1): void => {
      const laid = assertPresent(timeline, "the scene's timeline");
      const index = findStep(laid, position.index, direction);
      setPlaying(false);
      setAwaiting(undefined);
      ended.current = false;
      clock.current =
        (laid.starts[index] as number) +
        (laid.durations[index] as number) * 0.999;
      setPosition({ index, progress: 1 });
    },
    [timeline, position.index],
  );

  const cycleSpeed = useCallback((): void => {
    const next = speeds[(speeds.indexOf(pace.current) + 1) % speeds.length];
    pace.current = next as number;
    setSpeed(pace.current);
  }, [speeds]);

  const press = useCallback(
    (pressed: Element): void => {
      if (awaiting === undefined) return;
      const laid = assertPresent(timeline, "the scene's timeline");
      const waited = laid.steps[awaiting] as { on?: string };
      if (waited.on !== undefined && pressed.closest(waited.on) === null) {
        return;
      }
      practised.current = awaiting;
      setAwaiting(undefined);
      setPlaying(true);
    },
    [awaiting, timeline],
  );

  const motion = useMemo(
    () => ({
      screenRef,
      layerRef,
      frame,
      timeline,
      position,
      moment,
      profile,
      playing,
      speed,
      speeds,
      loop,
      reducedMotion: reduced,
      awaiting,
      play,
      pause,
      seek,
      stepKeyframe,
      cycleSpeed,
      setLoop,
      press,
    }),
    [
      frame,
      timeline,
      position,
      moment,
      profile,
      playing,
      speed,
      speeds,
      loop,
      reduced,
      awaiting,
      play,
      pause,
      seek,
      stepKeyframe,
      cycleSpeed,
      press,
    ],
  );

  // The providers round the scene are told of it, under a name of its own use, once it is laid out, again
  // whenever it changes, and once it is gone. What tells them is read when it is needed, like the callbacks.
  const id = useId();
  const tell = useRef(defaults.dispatch);
  tell.current = defaults.dispatch;
  const cast = useRef(scene);
  cast.current = scene;
  useEffect(() => {
    if (motion.timeline !== undefined) tell.current(id, scene, motion);
  }, [id, scene, motion]);
  useEffect(() => () => tell.current(id, cast.current, null), [id]);

  return motion;
};

export default useMotion;
