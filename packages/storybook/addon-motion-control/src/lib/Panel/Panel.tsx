// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

import { formatSpeed, formatTime } from "@canonical/motion-control/dom";
import * as React from "react";
import { Steps } from "./common/index.js";
import type { PanelProps } from "./types.js";

const componentCssClassName = "motion-control-panel";

/** A row of the panel. */
const ROW = { display: "flex", alignItems: "center", gap: 8 } as const;

/**
 * The player of the addon: for a scene of the story, back, play or pause and forward, the speed, the time, a
 * bar to scrub to any moment, the steps to go to, and a GIF or a video to record. A story with more than one
 * scene offers a choice of them.
 */
const Panel = ({
  reports,
  recording,
  onCommand,
  className,
  style,
  ...rest
}: PanelProps) => {
  const [chosen, setChosen] = React.useState<string>();
  const report =
    reports.find((one) => one.scene.id === chosen) ?? reports.at(0);
  const classes = [componentCssClassName, className].filter(Boolean).join(" ");
  if (report === undefined) {
    return (
      <div className={classes} style={{ padding: 16, ...style }} {...rest}>
        No motion scene in this story.
      </div>
    );
  }
  const { scene, timeline, position, time, playing, speed } = report;
  const { id } = scene;
  const busy = recording?.id === id && recording.progress < 1;
  const failed = recording?.id === id ? recording.error : undefined;
  return (
    <div
      className={classes}
      style={{ display: "grid", gap: 12, padding: 16, ...style }}
      {...rest}
    >
      <div style={ROW}>
        {reports.length > 1 && (
          <select
            aria-label="Scene"
            value={id}
            onChange={(event) => setChosen(event.target.value)}
          >
            {reports.map((one) => (
              <option key={one.scene.id} value={one.scene.id}>
                {one.scene.title}
              </option>
            ))}
          </select>
        )}
        <strong>{scene.title}</strong>
      </div>
      <div style={ROW}>
        <button
          type="button"
          aria-label="Previous keyframe"
          title="Previous keyframe"
          onClick={() => onCommand({ id, type: "step", direction: -1 })}
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => onCommand({ id, type: playing ? "pause" : "play" })}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          aria-label="Next keyframe"
          title="Next keyframe"
          onClick={() => onCommand({ id, type: "step", direction: 1 })}
        >
          →
        </button>
        <button
          type="button"
          aria-label="Speed"
          title="Speed"
          onClick={() => onCommand({ id, type: "speed" })}
        >
          {formatSpeed(speed)}
        </button>
        <output aria-label="Time">
          {formatTime("elapsed", time, timeline.total)} /{" "}
          {formatTime("total", time, timeline.total)}
        </output>
        <span style={{ flex: 1 }} />
        <button
          type="button"
          disabled={busy}
          onClick={() => onCommand({ id, type: "record", format: "gif" })}
        >
          Record a GIF
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onCommand({ id, type: "record", format: "mp4" })}
        >
          Record a video
        </button>
        {busy && (
          <output aria-label="Recording">
            {Math.round(recording.progress * 100)}%
          </output>
        )}
        {failed && <span role="alert">Could not record: {failed}</span>}
      </div>
      <input
        type="range"
        aria-label="Moment"
        min={0}
        max={timeline.total}
        step={10}
        value={time}
        onChange={(event) => {
          // Scrubbing holds the scene where the reader drags it.
          if (playing) onCommand({ id, type: "pause" });
          onCommand({ id, type: "seek", time: Number(event.target.value) });
        }}
      />
      <Steps
        timeline={timeline}
        position={position}
        onSeek={(start) => onCommand({ id, type: "seek", time: start })}
      />
    </div>
  );
};

export default Panel;
