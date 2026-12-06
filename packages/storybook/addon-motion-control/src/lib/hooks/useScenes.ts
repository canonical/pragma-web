import { useCallback, useEffect, useRef, useState } from "react";
import {
  CURRENT_STORY_WAS_SET,
  STORY_CHANGED,
} from "storybook/internal/core-events";
import { useChannel } from "storybook/manager-api";
import {
  EVENT_COMMAND,
  EVENT_LISTEN,
  EVENT_READY,
  EVENT_RECORDING,
  EVENT_RELEASE,
  EVENT_SCENES,
  EVENT_TICKS,
  EVENT_UNSUPPORTED,
  HEARTBEAT,
} from "../../constants.js";
import type {
  Command,
  Listening,
  Recording,
  SceneReport,
  SceneTick,
} from "../types.js";
import type { UseScenesProps, UseScenesResult } from "./types.js";

/**
 * Listens, from the manager, to what the preview tells of the story's scenes. While `active`, it says it listens,
 * again every `HEARTBEAT`, and that it stops once it is no longer active. When another story is chosen it
 * forgets the last one, and when a new story's bridge is ready it says again that it listens. A recording is
 * heard whether or not it listens.
 *
 * @param listener - A name of its own, so one listener stopping leaves the others.
 * @param options - Whether it listens now, and whether it wants where the scenes are as they play.
 * @returns The scenes, where each last was, the recording, and a way to ask the preview to move a scene.
 */
const useScenes = (
  ...[
    listener,
    { active = true, ticks: wantsTicks = false } = {},
  ]: UseScenesProps
): UseScenesResult => {
  const [reports, setReports] = useState<SceneReport[]>([]);
  const [ticks, setTicks] = useState<Record<string, SceneTick>>({});
  const [recording, setRecording] = useState<Recording>();
  const [unsupported, setUnsupported] = useState(false);
  const listen = useRef<() => void>(undefined);
  // A listener that does not want ticks keeps none, so it does not draw again as the scenes move.
  const wants = useRef(wantsTicks);
  wants.current = wantsTicks;
  // Another story forgets this one's scenes and recording, whether or not it has a bridge to say it is ready.
  const forget = (): void => {
    setReports([]);
    setTicks({});
    setRecording(undefined);
    setUnsupported(false);
  };
  const emit = useChannel({
    [STORY_CHANGED]: forget,
    [CURRENT_STORY_WAS_SET]: forget,
    [EVENT_SCENES]: (told: SceneReport[]) => setReports(told),
    [EVENT_TICKS]: (moved: SceneTick[]) => {
      if (!wants.current) return;
      setTicks((all) => ({
        ...all,
        ...Object.fromEntries(moved.map((tick) => [tick.id, tick])),
      }));
    },
    [EVENT_RECORDING]: (told: Recording) => setRecording(told),
    [EVENT_UNSUPPORTED]: () => setUnsupported(true),
    [EVENT_READY]: () => {
      forget();
      listen.current?.();
    },
  });
  useEffect(() => {
    if (!active) return;
    const say = (): void =>
      emit(EVENT_LISTEN, { listener, ticks: wantsTicks } satisfies Listening);
    listen.current = say;
    say();
    const beat = setInterval(say, HEARTBEAT);
    return () => {
      listen.current = undefined;
      clearInterval(beat);
      emit(EVENT_RELEASE, listener);
    };
  }, [emit, listener, wantsTicks, active]);
  // How a recording ended is shown until the reader asks for something else.
  const command = useCallback(
    (asked: Command): void => {
      setRecording((last) => (last?.outcome ? undefined : last));
      emit(EVENT_COMMAND, asked);
    },
    [emit],
  );
  return { reports, ticks, recording, unsupported, command };
};

export default useScenes;
