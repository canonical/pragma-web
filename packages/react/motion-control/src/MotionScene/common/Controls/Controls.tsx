import {
  formatSpeed,
  formatTime,
  PAUSE_SIGN,
  PLAY_SIGN,
  TIME_MODES,
  type TimeMode,
} from "@canonical/motion-control/dom";
import { describeAction } from "@canonical/motion-control/moment";
import { type PointerEvent, useState } from "react";
import type { ControlsProps } from "./types.js";

/**
 * The controls' row of a scene: back, play and forward; the bar, one segment per step, to press or drag to any
 * moment; and what is read off the bar, the speed and the time.
 */
const Controls = ({ motion, words }: ControlsProps) => {
  const [timeMode, setTimeMode] = useState<TimeMode>("elapsed");
  const { timeline, position, moment, playing } = motion;
  const total = timeline?.total ?? 0;
  const scrub = (event: PointerEvent<HTMLSpanElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const fraction = (event.clientX - box.left) / (box.width || 1);
    motion.seek(Math.max(0, Math.min(0.9999, fraction)) * total);
  };
  return (
    <>
      <span className="mo-nav">
        <button
          type="button"
          className="mo-st"
          title={words.back}
          aria-label={words.back}
          onClick={() => motion.stepKeyframe(-1)}
        >
          ←
        </button>
        <button
          type="button"
          className="mo-pp"
          title={playing ? words.pause : words.play}
          aria-label={playing ? words.pause : words.play}
          onClick={playing ? motion.pause : motion.play}
          // The signs are the drawings the package ships, the same as on a page without React.
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant of the package, not content.
          dangerouslySetInnerHTML={{ __html: playing ? PAUSE_SIGN : PLAY_SIGN }}
        />
        <button
          type="button"
          className="mo-st"
          title={words.forward}
          aria-label={words.forward}
          onClick={() => motion.stepKeyframe(1)}
        >
          →
        </button>
      </span>
      <span
        className="mo-tl"
        onPointerDown={(event) => {
          motion.pause();
          event.currentTarget.setPointerCapture?.(event.pointerId);
          scrub(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons > 0) scrub(event);
        }}
      >
        {timeline?.steps.map((step, index) => {
          const done =
            index < position.index
              ? 100
              : index === position.index
                ? position.progress * 100
                : 0;
          return (
            <span
              // The steps of a scene do not change order, so their place is their identity.
              // biome-ignore lint/suspicious/noArrayIndexKey: see above.
              key={index}
              className={`mo-seg${step.chapter ? " mo-ch" : ""}`}
              style={{ flexGrow: timeline.durations[index] }}
              title={"frame" in step ? step.frame : describeAction(step)}
            >
              <i style={{ width: `${done}%` }} />
            </span>
          );
        })}
      </span>
      <span className="mo-read">
        <button
          type="button"
          className="mo-speed"
          title={words.speed}
          onClick={motion.cycleSpeed}
        >
          {formatSpeed(motion.speed)}
        </button>
        <button
          type="button"
          className="mo-time"
          title={words.time[timeMode]}
          onClick={() =>
            setTimeMode(
              TIME_MODES[
                (TIME_MODES.indexOf(timeMode) + 1) % TIME_MODES.length
              ] as TimeMode,
            )
          }
        >
          {formatTime(timeMode, moment?.time ?? 0, total)}
        </button>
      </span>
    </>
  );
};

export default Controls;
