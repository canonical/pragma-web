// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

import type { Step } from "@canonical/motion-control/cast";
import { formatSpeed, formatTime } from "@canonical/motion-control/dom";
import { findKeyframe } from "@canonical/motion-control/timeline";
import {
  CloseIcon,
  DownloadIcon,
  FastForwardIcon,
  PlayBackIcon,
  PlayIcon,
  PlayNextIcon,
  RewindIcon,
  StopAltIcon,
  SyncIcon,
  VideoIcon,
} from "@storybook/icons";
import * as React from "react";
import {
  Button,
  EmptyTabContent,
  Select,
  Separator,
  ToggleButton,
  Toolbar,
} from "storybook/internal/components";
import { type StorybookTheme, useTheme } from "storybook/theming/emotion";
import { NEEDS_PROVIDER } from "../../constants.js";
import nameStep from "../nameStep.js";
import readCaption from "../readCaption.js";
import type { Command, Recording, SceneTick } from "../types.js";
import { Caption, Scrubber, Steps } from "./common/index.js";
import type { PanelProps } from "./types.js";

const componentCssClassName = "ds motion-control-panel";

/** A command, without the scene it names: the panel names the scene in view. */
type Asked<C = Command> = C extends Command ? Omit<C, "id"> : never;

/** Kept out of sight, for a screen reader only. */
const HIDDEN = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

/** Where a scene stands before the preview has said. */
const START: Omit<SceneTick, "id"> = {
  position: { index: 0, progress: 0 },
  time: 0,
  playing: false,
  speed: 1,
  loop: true,
};

/** Whether a key pressed there belongs to the control itself: a field other than the bar, a list or a menu. */
const ownsKeys = (target: EventTarget): boolean =>
  target instanceof Element &&
  target.closest(
    'input:not([type="range"]), select, textarea, [role="listbox"], [aria-haspopup]',
  ) !== null;

/**
 * The player of the addon, and the only one a scene has while the addon is on: for a scene of the story, its
 * title, to its start, back, play or pause, forward and to its end, the speed, whether it loops, the time, a
 * GIF or a video to record, the caption of the moment in view as the scene's own figure words it, a bar to
 * scrub to any moment, and the steps to go to. A story with more than one scene offers a choice of them, two
 * uses of one cast apart.
 *
 * With focus in the panel, on its body, the bar or a step, Space plays or pauses, the left and right arrows go
 * back and forward by keyframe, Home and End go to the start and the end, and L turns looping on or off; in the
 * toolbar the arrows move between its controls, and a key with Alt, Ctrl or Cmd is left to Storybook. A screen
 * reader hears when the scene plays or pauses, the step it pauses at, and when a recording starts and ends;
 * the time is the bar's to say, never a live region.
 */
const Panel = ({
  reports,
  ticks,
  recording,
  unsupported = false,
  onCommand,
  className,
  style,
  ...rest
}: PanelProps) => {
  const theme = useTheme() as StorybookTheme;
  const [chosen, setChosen] = React.useState<string>();
  const report = reports.find((one) => one.id === chosen) ?? reports.at(0);
  const id = report?.id;
  // The latest way to send a command, behind callbacks that stay the same, so the steps draw only as they change.
  const sending = React.useRef(onCommand);
  sending.current = onCommand;
  const send = React.useCallback(
    (command: Asked): void => {
      sending.current({ ...command, id } as Command);
    },
    [id],
  );
  const seek = React.useCallback(
    (time: number): void => send({ type: "seek", time }),
    [send],
  );
  // The choice of scenes, the same list while the scenes are, so the menu stays open as the reader browses it.
  // Two uses of one cast are told apart by their place among the uses.
  const options = React.useMemo(
    () =>
      reports.map((one) => {
        const same = reports.filter(
          (other) => other.scene.title === one.scene.title,
        );
        return {
          value: one.id,
          title:
            same.length > 1
              ? `${one.scene.title} (${same.indexOf(one) + 1})`
              : one.scene.title,
        };
      }),
    [reports],
  );
  // One recording runs in the story at a time, of whichever scene: while it does, every scene is held.
  const running =
    recording !== undefined && recording.outcome === undefined
      ? recording
      : undefined;
  const busy = running !== undefined;
  // When a recording ends, its Cancel goes; focus that was on it goes back to what started the recording.
  const region = React.useRef<HTMLElement>(null);
  const starter = React.useRef<HTMLElement>(null);
  const wasBusy = React.useRef(busy);
  React.useEffect(() => {
    if (wasBusy.current && !busy && document.activeElement === document.body) {
      (starter.current ?? region.current)?.focus();
    }
    wasBusy.current = busy;
  }, [busy]);
  const classes = [componentCssClassName, className].filter(Boolean).join(" ");
  if (report === undefined) {
    return (
      <section className={classes} style={style} {...rest}>
        {unsupported ? (
          <EmptyTabContent
            title="Motion control cannot reach this story's scenes."
            description={NEEDS_PROVIDER}
          />
        ) : (
          <EmptyTabContent
            title="No motion scene in this story."
            description="A story shows a scene with MotionScene, MotionHint, MotionSlide or a figure made with useMotion."
          />
        )}
      </section>
    );
  }
  const { scene, timeline } = report;
  // A tick from before the scene was laid out again may name a step it no longer has: the scene stands at its
  // start until the next tick.
  const told = ticks[report.id];
  const { position, time, playing, speed, loop, awaiting } =
    told !== undefined && told.position.index < timeline.steps.length
      ? told
      : START;
  const { keyframes, total } = timeline;
  const mine = recording?.id === report.id ? recording : undefined;
  const ended = mine?.outcome;
  const atFirst = position.index === keyframes.at(0);
  const atLast = findKeyframe(timeline, position.index) === keyframes.at(-1);
  const step = timeline.steps.at(position.index) as Step;
  const announcement = busy
    ? "Recording the scene."
    : ended === "saved"
      ? "Recording saved."
      : ended === "cancelled"
        ? "Recording cancelled."
        : ended === "failed"
          ? ""
          : playing
            ? "Playing."
            : `Paused, step ${position.index + 1} of ${timeline.steps.length}: ${nameStep(step)}${awaiting === undefined ? "" : ", waiting for the reader"}.`;
  const shortcut = (event: React.KeyboardEvent<HTMLElement>): void => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      busy ||
      ownsKeys(event.target)
    ) {
      return;
    }
    const onButton = event.target instanceof HTMLButtonElement;
    let asked: Asked | undefined;
    switch (event.key) {
      case " ":
        if (!onButton) asked = { type: playing ? "pause" : "play" };
        break;
      case "ArrowLeft":
        if (!atFirst) asked = { type: "step", direction: -1 };
        break;
      case "ArrowRight":
        if (!atLast) asked = { type: "step", direction: 1 };
        break;
      case "Home":
        asked = { type: "seek", time: 0 };
        break;
      case "End":
        asked = { type: "seek", time: total };
        break;
      case "l":
      case "L":
        asked = { type: "loop", on: !loop };
        break;
    }
    if (asked === undefined) return;
    event.preventDefault();
    send(asked);
  };
  return (
    <section
      className={classes}
      aria-label="Motion player"
      aria-keyshortcuts="Space ArrowLeft ArrowRight Home End L"
      tabIndex={-1}
      ref={region}
      onKeyDown={shortcut}
      style={{ display: "grid", gap: 8, ...style }}
      {...rest}
    >
      <Toolbar aria-label="Motion controls">
        {/* With several scenes, the choice names the one in view; with one, its title does. */}
        {reports.length > 1 ? (
          <Select
            ariaLabel="Scene"
            padding="small"
            disabled={busy}
            defaultOptions={report.id}
            options={options}
            onSelect={(value) => setChosen(String(value))}
          />
        ) : (
          <strong style={{ padding: "0 8px" }}>{scene.title}</strong>
        )}
        <Separator />
        <Button
          variant="ghost"
          padding="small"
          ariaLabel="Go to start"
          disabled={busy || time <= 0}
          onClick={() => seek(0)}
        >
          <RewindIcon />
        </Button>
        <Button
          variant="ghost"
          padding="small"
          ariaLabel="Previous keyframe"
          disabled={busy || atFirst}
          onClick={() => send({ type: "step", direction: -1 })}
        >
          <PlayBackIcon />
        </Button>
        <Button
          variant="ghost"
          padding="small"
          ariaLabel={playing ? "Pause" : "Play"}
          disabled={busy}
          onClick={() => send({ type: playing ? "pause" : "play" })}
        >
          {playing ? <StopAltIcon /> : <PlayIcon />}
        </Button>
        <Button
          variant="ghost"
          padding="small"
          ariaLabel="Next keyframe"
          disabled={busy || atLast}
          onClick={() => send({ type: "step", direction: 1 })}
        >
          <PlayNextIcon />
        </Button>
        <Button
          variant="ghost"
          padding="small"
          ariaLabel="Go to end"
          disabled={busy || time >= total}
          onClick={() => seek(total)}
        >
          <FastForwardIcon />
        </Button>
        <Button
          variant="ghost"
          padding="small"
          ariaLabel={`Speed ${formatSpeed(speed)}`}
          disabled={busy}
          onClick={() => send({ type: "speed" })}
        >
          {formatSpeed(speed)}
        </Button>
        <ToggleButton
          variant="ghost"
          padding="small"
          ariaLabel="Loop"
          pressed={loop}
          disabled={busy}
          onClick={() => send({ type: "loop", on: !loop })}
        >
          <SyncIcon />
        </ToggleButton>
        <Separator />
        <span style={{ padding: "0 8px", color: theme.textMutedColor }}>
          {formatTime("elapsed", time, total)} /{" "}
          {formatTime("total", time, total)}
        </span>
        <Separator />
        <Button
          variant="ghost"
          padding="small"
          ariaLabel="Record a GIF"
          disabled={busy}
          onClick={(event) => {
            starter.current = event.currentTarget;
            send({ type: "record", format: "gif" });
          }}
        >
          <DownloadIcon /> GIF
        </Button>
        <Button
          variant="ghost"
          padding="small"
          ariaLabel="Record a video"
          disabled={busy}
          onClick={(event) => {
            starter.current = event.currentTarget;
            send({ type: "record", format: "mp4" });
          }}
        >
          <VideoIcon /> Video
        </Button>
        {busy && (
          <React.Fragment>
            <span style={{ padding: "0 8px" }}>
              {Math.round((running as Recording).progress * 100)}%
            </span>
            <Button
              variant="ghost"
              padding="small"
              ariaLabel="Cancel recording"
              onClick={() =>
                sending.current({
                  id: (running as Recording).id,
                  type: "cancel",
                })
              }
            >
              <CloseIcon />
            </Button>
          </React.Fragment>
        )}
      </Toolbar>
      {ended === "failed" && (
        <span
          role="alert"
          style={{ padding: "0 16px", color: theme.color.negative }}
        >
          Could not record: {mine?.error}
        </span>
      )}
      <div style={{ display: "grid", gap: 8, padding: "0 16px 16px" }}>
        <Caption
          scene={scene}
          caption={readCaption(report, position)}
          waiting={awaiting === position.index}
        />
        <Scrubber
          key={report.id}
          time={time}
          total={total}
          disabled={busy}
          onSeek={(to) => {
            // Scrubbing holds the scene where the reader drags it.
            if (playing) send({ type: "pause" });
            seek(to);
          }}
        />
        <Steps
          timeline={timeline}
          current={position.index}
          awaiting={awaiting}
          disabled={busy}
          onSeek={seek}
        />
      </div>
      <span role="status" style={HIDDEN}>
        {announcement}
      </span>
    </section>
  );
};

export default Panel;
