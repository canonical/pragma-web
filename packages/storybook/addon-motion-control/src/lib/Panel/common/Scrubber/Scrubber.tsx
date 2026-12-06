// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

import { formatTime } from "@canonical/motion-control/dom";
import * as React from "react";
import { SCRUB_PAGE, SCRUB_STEP } from "../../../../constants.js";
import type { ScrubberProps } from "./types.js";

const componentCssClassName = "ds motion-control-scrubber";

/** Where the reader has put the scrubber, while the scene has not caught up with it. */
interface Scrub {
  /** The time the reader put it at. */
  value: number;
  /** Whether the reader is still dragging it. */
  held: boolean;
  /** The scene's time when the reader moved it: once the scene has moved from it, the reader's value is dropped. */
  from: number;
}

/**
 * A bar to scrub a scene to any moment. While the reader drags it, and after until the scene moves, it stands
 * where the reader put it rather than where the scene last said it was. The arrow keys move it a quarter of a
 * second, Page Up and Page Down a tenth of the scene, Home and End to its start and its end.
 */
const Scrubber = ({
  time,
  total,
  disabled,
  onSeek,
  className,
  style,
  ...rest
}: ScrubberProps) => {
  const [scrub, setScrub] = React.useState<Scrub>();
  // Once the reader has let go and the scene has moved on, the bar follows the scene again.
  React.useEffect(() => {
    if (scrub !== undefined && !scrub.held && time !== scrub.from) {
      setScrub(undefined);
    }
  }, [scrub, time]);
  // A drag let go of off the bar still ends.
  const held = scrub?.held === true;
  React.useEffect(() => {
    if (!held) return;
    const letGo = (): void =>
      setScrub((last) => last && { ...last, held: false });
    window.addEventListener("pointerup", letGo);
    window.addEventListener("pointercancel", letGo);
    return () => {
      window.removeEventListener("pointerup", letGo);
      window.removeEventListener("pointercancel", letGo);
    };
  }, [held]);
  const shown = scrub?.value ?? time;
  const go = (value: number, held = false): void => {
    const clamped = Math.min(total, Math.max(0, value));
    setScrub({ value: clamped, held, from: scrub?.held ? scrub.from : time });
    onSeek(clamped);
  };
  const keys: Record<string, number> = {
    ArrowLeft: shown - SCRUB_STEP,
    ArrowDown: shown - SCRUB_STEP,
    ArrowRight: shown + SCRUB_STEP,
    ArrowUp: shown + SCRUB_STEP,
    PageDown: shown - total * SCRUB_PAGE,
    PageUp: shown + total * SCRUB_PAGE,
    Home: 0,
    End: total,
  };
  return (
    <input
      type="range"
      aria-label="Moment"
      aria-valuetext={`${formatTime("elapsed", shown, total)} of ${formatTime("total", shown, total)}`}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={{ width: "100%", ...style }}
      min={0}
      max={total}
      step="any"
      value={shown}
      disabled={disabled}
      onPointerDown={() => setScrub({ value: shown, held: true, from: time })}
      onChange={(event) => go(Number(event.target.value), scrub?.held)}
      onKeyDown={(event) => {
        const to = keys[event.key];
        if (to === undefined) return;
        event.preventDefault();
        go(to);
      }}
      {...rest}
    />
  );
};

export default Scrubber;
