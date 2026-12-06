import type { Scene } from "@canonical/motion-control/cast";
import {
  MotionProvider,
  type UseMotionResult,
} from "@canonical/react-motion-control";
import { useCallback, useEffect, useRef } from "react";
import type { Channel } from "storybook/internal/channels";
import {
  EVENT_COMMAND,
  EVENT_RECORDING,
  EVENT_REQUEST,
  EVENT_SCENES,
  REPORT_INTERVAL,
} from "../../constants.js";
import recordScene from "../recordScene.js";
import reportScene from "../reportScene.js";
import type { Command } from "../types.js";
import type { BridgeProps } from "./types.js";

/** A scene of the story, as it last said it plays. */
interface Played {
  scene: Scene;
  motion: UseMotionResult;
}

/** Does what the manager asked to a scene, and tells it how a recording goes. */
const runCommand = (
  command: Command,
  { scene, motion }: Played,
  channel: Channel,
): void => {
  if (command.type === "play") motion.play();
  if (command.type === "pause") motion.pause();
  if (command.type === "speed") motion.cycleSpeed();
  if (command.type === "step") motion.stepKeyframe(command.direction);
  if (command.type === "seek") motion.seek(command.time);
  if (command.type !== "record") return;
  const { id } = scene;
  recordScene(scene, motion, command.format, (progress) =>
    channel.emit(EVENT_RECORDING, { id, progress }),
  ).then(
    () => channel.emit(EVENT_RECORDING, { id, progress: 1 }),
    (error: unknown) =>
      channel.emit(EVENT_RECORDING, {
        id,
        progress: 1,
        error: error instanceof Error ? error.message : String(error),
      }),
  );
};

/**
 * Joins the scenes of a story to the manager. It hands them the toolbar's settings, tells the manager where
 * each of them is as it plays, and moves them as the manager asks. A story holds one bridge, made afresh for
 * each story, so the manager hears of the scenes of the story in view only.
 */
const Bridge = ({ channel, reducedMotion, lazy, children }: BridgeProps) => {
  const played = useRef(new Map<string, Played>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // A scene playing changes many times a second: the changes are gathered and told together.
  const report = useCallback((): void => {
    timer.current ??= setTimeout(() => {
      timer.current = undefined;
      channel.emit(
        EVENT_SCENES,
        Array.from(played.current.values(), ({ scene, motion }) =>
          reportScene(scene, motion),
        ),
      );
    }, REPORT_INTERVAL);
  }, [channel]);
  const onMotion = useCallback(
    (scene: Scene, motion: UseMotionResult): void => {
      played.current.set(scene.id, { scene, motion });
      report();
    },
    [report],
  );
  useEffect(() => {
    const command = (asked: Command): void => {
      const found = played.current.get(asked.id);
      if (found) runCommand(asked, found, channel);
    };
    channel.on(EVENT_COMMAND, command);
    channel.on(EVENT_REQUEST, report);
    // A story without scenes says so, so the manager forgets the last story's.
    report();
    return () => {
      channel.off(EVENT_COMMAND, command);
      channel.off(EVENT_REQUEST, report);
      clearTimeout(timer.current);
      timer.current = undefined;
    };
  }, [channel, report]);
  return (
    <MotionProvider
      reducedMotion={reducedMotion}
      lazy={lazy}
      onMotion={onMotion}
    >
      {children}
    </MotionProvider>
  );
};

export default Bridge;
