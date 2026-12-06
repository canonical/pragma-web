import type { Scene } from "@canonical/motion-control/cast";
import { assertPresent, IN_VIEW } from "@canonical/motion-control/dom";
import type { UseMotionResult } from "@canonical/react-motion-control";
import * as motionReact from "@canonical/react-motion-control";
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import {
  EVENT_COMMAND,
  EVENT_LISTEN,
  EVENT_READY,
  EVENT_RECORDING,
  EVENT_RELEASE,
  EVENT_SCENES,
  EVENT_TICKS,
  EVENT_UNSUPPORTED,
  LAPSE,
  POSED_CLASS,
  POSED_MARK,
  REPORT_INTERVAL,
  SCREEN_ONLY,
} from "../../constants.js";
import explainPose from "../explainPose.js";
import findFigure from "../findFigure.js";
import installPoseRules from "../installPoseRules.js";
import keepTelling from "../keepTelling.js";
import recordScene from "../recordScene.js";
import reportScene from "../reportScene.js";
import resolvePose from "../resolvePose.js";
import tickScene from "../tickScene.js";
import type {
  Command,
  Listening,
  Recording,
  RecordStop,
  SceneReport,
} from "../types.js";
import Context from "./Context.js";
import type { BridgeProps } from "./types.js";

// A `@canonical/react-motion-control` older than 0.51.0 has no `MotionProvider`; read through the namespace, it
// is then missing rather than an import that breaks the story.
const { MotionProvider } = motionReact as Partial<typeof motionReact>;

/** A use of a scene in the story, as it last said it plays, and the screen it plays on. */
interface Played {
  scene: Scene;
  motion: UseMotionResult;
  screen: Element;
}

/**
 * What the reader asks of a scene that makes its playing theirs: the viewport no longer starts it again, and a
 * pose no longer holds it.
 */
const TAKES_OVER: ReadonlySet<Command["type"]> = new Set([
  "play",
  "pause",
  "step",
  "seek",
  "record",
]);

/** A listener in the manager, and the timer that forgets it if it stops saying it listens. */
interface Listener {
  ticks: boolean;
  lapse: ReturnType<typeof setTimeout>;
}

/**
 * Joins the scenes of a story to the manager. Whatever each scene's own props say, it forces the toolbar's
 * reduced motion on them, has every one of them laid out at once wherever it stands on the page, so all are
 * told of at once, and leaves each its screen alone in the frame: the Motion panel is its player, names it and
 * reads its caption. A scene still plays only while it can be seen: one that leaves the viewport, or starts by
 * itself out of it, is paused, and goes on when it comes back, unless the reader has played, paused, stepped,
 * scrubbed or recorded it from the panel meanwhile.
 *
 * It tells the manager what scenes there are and where each of them is while a panel listens, and moves them as
 * the manager asks. A story holds one bridge, made afresh for each story, so the manager hears of the scenes of
 * the story in view only; a bridge inside another does nothing of its own. With a
 * `@canonical/react-motion-control` that has no `MotionProvider`, the story is left as it is and the panel is
 * told why.
 *
 * What scenes there are is told when one comes, goes or is laid out again; where they are, in small ticks of
 * the scenes that moved, gathered every `REPORT_INTERVAL`. Nothing is told while nobody listens.
 *
 * A story with a pose is held at it: no scene of it starts by itself, so none ever starts its clock, and each
 * is drawn once at the moment the pose names, as a recording draws a moment, as soon as it is laid out and
 * before the page is painted, wherever it stands on the page. Its figure carries `POSED_CLASS` from then on,
 * under which nothing in it moves by itself and no symbol shows, and `POSED_MARK` once it is drawn, for a test
 * to wait for. A scene stays so until the reader plays, pauses, steps, scrubs or records it from the panel,
 * which goes on from there. A pose that names a frame one of the story's scenes does not show fails the story
 * with an error, and no scene is drawn at any other moment.
 */
const Bridge = ({ channel, reducedMotion, pose, children }: BridgeProps) => {
  // A story wrapped twice, as by the preview and by its own decorators, is joined to the manager once.
  const nested = useContext(Context);
  const played = useRef(new Map<string, Played>());
  const listeners = useRef(new Map<string, Listener>());
  const recordings = useRef(new Map<string, AbortController>());
  // The scenes the bridge paused because they left the viewport, to go on when they come back, and what
  // watches the viewport for them, where the browser can.
  const suspended = useRef(new Set<string>());
  // Whether each scene's screen can be seen, as the viewport last said, and the scenes the reader has just
  // asked to play, which then play wherever they stand.
  const inView = useRef(new Map<string, boolean>());
  const byReader = useRef(new Set<string>());
  const watcher = useRef<IntersectionObserver>(undefined);
  // How far the recording that runs is, told again to a panel that comes while it runs.
  const running = useRef<Recording>(undefined);
  // What the manager was last told: whether the list of scenes has changed since, and each scene's last tick.
  const stale = useRef(true);
  const told = useRef(new Map<string, string>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mounted = useRef(true);
  // The pose the story holds its scenes at, read when it is needed. The scenes that wait to be drawn at it,
  // each with the pose it waits for, and whether they are about to be; the figure of each scene drawn at it,
  // which carries its marks; and the scenes the reader has taken over, which the pose no longer holds.
  const held = useRef(pose);
  held.current = pose;
  const posing = useRef(new Map<string, string>());
  const drawing = useRef(false);
  const posed = useRef(new Map<string, HTMLElement>());
  const taken = useRef(new Set<string>());
  // Why the story cannot be shown at its pose, once one of its scenes has not got the frame it names.
  const [failure, setFailure] = useState<Error>();

  const emit = useCallback(
    (event: string, payload?: unknown): void => {
      if (mounted.current) channel.emit(event, payload);
    },
    [channel],
  );

  const report = useCallback(
    (): SceneReport[] =>
      Array.from(played.current, ([id, { scene, motion }]) =>
        reportScene(id, scene, motion, held.current),
      ),
    [],
  );

  const flush = useCallback((): void => {
    timer.current = undefined;
    if (listeners.current.size === 0) return;
    if (stale.current) {
      stale.current = false;
      emit(EVENT_SCENES, report());
    }
    if (!Array.from(listeners.current.values()).some(({ ticks }) => ticks)) {
      return;
    }
    const moved = Array.from(played.current, ([id, { motion }]) =>
      tickScene(id, motion),
    ).filter((tick) => {
      const key = JSON.stringify(tick);
      if (told.current.get(tick.id) === key) return false;
      told.current.set(tick.id, key);
      return true;
    });
    if (moved.length > 0) emit(EVENT_TICKS, moved);
  }, [emit, report]);

  const schedule = useCallback((): void => {
    if (listeners.current.size === 0) return;
    timer.current ??= setTimeout(flush, REPORT_INTERVAL);
  }, [flush]);

  // Lets a scene go from its pose: it no longer waits to be drawn at it, and its figure loses the marks, so it
  // moves and shows its symbols as any scene does.
  const free = useCallback((id: string): void => {
    posing.current.delete(id);
    const figure = posed.current.get(id);
    figure?.classList.remove(POSED_CLASS);
    figure?.removeAttribute(POSED_MARK);
    posed.current.delete(id);
  }, []);

  // Draws the scenes that wait at their pose, all in one go. It runs outside React's own work, where a moment
  // can be put on the page at once, and before the page is next painted. Should one of them not show the frame
  // the pose names, none is drawn: the manager is told what scenes there are whether or not a panel listens,
  // and a panel that comes later is told too, so the lint panel can say what is wrong once the story is gone;
  // and the story fails.
  const draw = useCallback((): void => {
    drawing.current = false;
    const waiting = Array.from(posing.current, ([id, at]) => {
      const { scene, motion, screen } = assertPresent(
        played.current.get(id),
        "the scene that waits at its pose",
      );
      const timeline = assertPresent(motion.timeline, "the scene's timeline");
      const time = resolvePose(timeline, at);
      return { id, at, scene, motion, screen, timeline, time };
    });
    posing.current.clear();
    if (waiting.length === 0) return;
    const lost = waiting.filter(({ time }) => time === undefined);
    if (lost.length > 0) {
      const reports = report();
      emit(EVENT_SCENES, reports);
      keepTelling(channel, reports);
      const why = lost.map(({ scene, timeline, at }) =>
        explainPose(scene, timeline, at),
      );
      flushSync(() => setFailure(new Error(`motion: ${why.join(" ")}`)));
      return;
    }
    for (const { id, screen } of waiting) {
      const figure = findFigure(screen);
      installPoseRules(figure.ownerDocument);
      figure.classList.add(POSED_CLASS);
      posed.current.set(id, figure);
    }
    flushSync(() => {
      for (const { motion, time } of waiting) {
        motion.pause();
        motion.seek(assertPresent(time, "the moment of the pose"));
      }
    });
    for (const { id, at } of waiting) {
      posed.current.get(id)?.setAttribute(POSED_MARK, at);
    }
  }, [channel, emit, report]);

  // Has a scene wait to be drawn at a pose, with the others that wait, as soon as what React is doing is done.
  const hold = useCallback(
    (id: string, at: string): void => {
      free(id);
      posing.current.set(id, at);
      if (drawing.current) return;
      drawing.current = true;
      queueMicrotask(draw);
    },
    [free, draw],
  );

  // Every scene is laid out wherever it stands, but its clock runs only while its screen can be seen.
  const watch = useCallback((screen: Element): void => {
    if (typeof IntersectionObserver === "undefined") return;
    watcher.current ??= new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const found = Array.from(played.current).find(
            ([, one]) => one.screen === entry.target,
          );
          // A scene that went just before the viewport said where it was.
          if (found === undefined) continue;
          const [id, { motion }] = found;
          inView.current.set(id, entry.isIntersecting);
          if (entry.isIntersecting) {
            if (suspended.current.delete(id)) motion.play();
          } else if (motion.playing) {
            suspended.current.add(id);
            motion.pause();
          }
        }
      },
      { threshold: IN_VIEW },
    );
    watcher.current.observe(screen);
  }, []);

  const onMotion = useCallback(
    (id: string, scene: Scene, motion: UseMotionResult | null): void => {
      const before = played.current.get(id);
      if (motion === null) {
        if (before === undefined) return;
        played.current.delete(id);
        told.current.delete(id);
        suspended.current.delete(id);
        inView.current.delete(id);
        byReader.current.delete(id);
        free(id);
        taken.current.delete(id);
        watcher.current?.unobserve(before.screen);
        recordings.current.get(id)?.abort("gone" satisfies RecordStop);
        stale.current = true;
      } else {
        // A scene laid out in time has its screen on the page.
        const screen =
          before?.screen ??
          assertPresent(motion.screenRef.current, "the scene's screen");
        played.current.set(id, { scene, motion, screen });
        if (before === undefined) watch(screen);
        if (
          before?.scene !== scene ||
          before.motion.timeline !== motion.timeline
        ) {
          stale.current = true;
          // A recording of a scene laid out again would mix two scenes in one file: it stops.
          recordings.current.get(id)?.abort("relayout" satisfies RecordStop);
          // A scene of a story with a pose is drawn at it once it is laid out, and again when it is laid out
          // again, which sends it back to its start, unless the reader has taken it over.
          if (held.current !== undefined && !taken.current.has(id)) {
            hold(id, held.current);
          }
        } else if (before.motion.reducedMotion !== motion.reducedMotion) {
          // The panel words the caption as the figure does, which differs for a scene that plays as cuts.
          stale.current = true;
        }
        // A scene that starts while it cannot be seen, and not because the reader asked, waits until it can:
        // one told to start by itself after it was laid out, or one that started before the viewport said where
        // it was.
        if (motion.playing && !before?.motion.playing) {
          const asked = byReader.current.delete(id);
          if (!asked && inView.current.get(id) === false) {
            suspended.current.add(id);
            motion.pause();
          }
        }
      }
      schedule();
    },
    [schedule, watch, free, hold],
  );

  const record = useCallback(
    (command: Extract<Command, { type: "record" }>, found: Played): void => {
      const { id } = command;
      // One recording in the story at a time: another press while it runs is refused.
      if (recordings.current.size > 0) return;
      const controller = new AbortController();
      recordings.current.set(id, controller);
      const tell = (recording: Omit<Recording, "id">): void => {
        running.current =
          recording.outcome === undefined ? { id, ...recording } : undefined;
        emit(EVENT_RECORDING, { id, ...recording });
      };
      tell({ progress: 0 });
      recordScene(found.scene, found.motion, command.format, {
        signal: controller.signal,
        onProgress: (progress) => tell({ progress }),
      })
        .then(
          () => tell({ progress: 1, outcome: "saved" }),
          (error: unknown) =>
            tell(
              controller.signal.aborted
                ? { progress: 1, outcome: "cancelled" }
                : {
                    progress: 1,
                    outcome: "failed",
                    error:
                      error instanceof Error ? error.message : String(error),
                  },
            ),
        )
        .finally(() => recordings.current.delete(id));
    },
    [emit],
  );

  // A story whose pose changes while it is shown has every scene drawn at the new one, those the reader had
  // taken over too; one that loses its pose lets its scenes go, and they start by themselves as any do.
  useLayoutEffect(() => {
    taken.current.clear();
    for (const id of played.current.keys()) {
      if (pose === undefined) free(id);
      else hold(id, pose);
    }
  }, [pose, free, hold]);

  useEffect(() => {
    if (nested) return;
    mounted.current = true;
    const current = {
      listeners: listeners.current,
      recordings: recordings.current,
    };
    const command = (asked: Command): void => {
      const found = played.current.get(asked.id);
      if (found === undefined) return;
      const { motion } = found;
      if (TAKES_OVER.has(asked.type)) {
        suspended.current.delete(asked.id);
        // What the reader does to a scene held at a pose lets it go, and starts from where it was held.
        free(asked.id);
        taken.current.add(asked.id);
      }
      switch (asked.type) {
        case "record":
          record(asked, found);
          break;
        case "cancel":
          current.recordings
            .get(asked.id)
            ?.abort("cancel" satisfies RecordStop);
          break;
        case "play":
          if (!motion.playing) byReader.current.add(asked.id);
          motion.play();
          break;
        case "pause":
          motion.pause();
          break;
        case "speed":
          motion.cycleSpeed();
          break;
        case "loop":
          motion.setLoop(asked.on);
          break;
        case "step":
          motion.stepKeyframe(asked.direction);
          break;
        default:
          motion.seek(asked.time);
      }
    };
    const forget = (listener: string): void => {
      clearTimeout(current.listeners.get(listener)?.lapse);
      current.listeners.delete(listener);
    };
    // A listener that comes, or comes back after it stopped, hears everything again; one that only says it
    // still listens keeps hearing what changes.
    const listen = ({ listener, ticks }: Listening): void => {
      const known = current.listeners.get(listener);
      clearTimeout(known?.lapse);
      current.listeners.set(listener, {
        ticks,
        lapse: setTimeout(() => forget(listener), LAPSE),
      });
      // Without a provider to reach them, the story's scenes cannot be told of: the panel says why.
      if (MotionProvider === undefined) {
        emit(EVENT_UNSUPPORTED);
        return;
      }
      if (known === undefined && running.current !== undefined) {
        emit(EVENT_RECORDING, running.current);
      }
      if (known?.ticks === ticks) return;
      stale.current = true;
      told.current.clear();
      schedule();
    };
    channel.on(EVENT_COMMAND, command);
    channel.on(EVENT_LISTEN, listen);
    channel.on(EVENT_RELEASE, forget);
    // The manager forgets the last story's scenes, and says again whether it listens.
    emit(EVENT_READY);
    return () => {
      mounted.current = false;
      channel.off(EVENT_COMMAND, command);
      channel.off(EVENT_LISTEN, listen);
      channel.off(EVENT_RELEASE, forget);
      clearTimeout(timer.current);
      timer.current = undefined;
      for (const listener of current.listeners.keys()) forget(listener);
      watcher.current?.disconnect();
      watcher.current = undefined;
      // A recording does not outlive its story.
      for (const controller of current.recordings.values()) {
        controller.abort("gone" satisfies RecordStop);
      }
    };
  }, [channel, emit, record, schedule, nested, free]);

  if (failure !== undefined) throw failure;
  if (nested || MotionProvider === undefined) return children;
  return (
    <Context value>
      <MotionProvider
        force
        reducedMotion={reducedMotion}
        lazy={false}
        autoPlay={pose === undefined ? undefined : false}
        show={SCREEN_ONLY}
        onMotion={onMotion}
      >
        {children}
      </MotionProvider>
    </Context>
  );
};

export default Bridge;
