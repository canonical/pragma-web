// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

import { AccessibilityIcon, EyeIcon, PlayHollowIcon } from "@storybook/icons";
// biome-ignore lint/correctness/noUnusedImports: the JSX below compiles to `React.createElement`, by the pragma above.
import * as React from "react";
import { Select, ToggleButton } from "storybook/internal/components";
import {
  KEY_FRAME_PLAYER,
  KEY_LAZY,
  KEY_REDUCED_MOTION,
  LAZY_SETTINGS,
  REDUCED_MOTION_SETTINGS,
} from "../../constants.js";
import type { LazySetting, ReducedMotionSetting } from "../types.js";
import type { ToolProps } from "./types.js";

const componentCssClassName = "ds motion-control-tool";

const REDUCED_MOTION_TITLES: Record<ReducedMotionSetting, string> = {
  user: "System motion",
  always: "Reduced motion",
  never: "Full motion",
};

const LAZY_TITLES: Record<LazySetting, string> = {
  scene: "As each scene says",
  near: "Only near the viewport",
  everywhere: "Everywhere",
};

// The options of each control, made once, so a menu stays open as the reader browses it.
const REDUCED_MOTION_OPTIONS = REDUCED_MOTION_SETTINGS.map((value) => ({
  value,
  title: REDUCED_MOTION_TITLES[value],
}));
const LAZY_OPTIONS = LAZY_SETTINGS.map((value) => ({
  value,
  title: LAZY_TITLES[value],
}));

/** Says, after a tooltip, why its control is locked, when it is. */
const because = (reason: string | undefined): string =>
  reason ? ` (${reason})` : "";

/**
 * The toolbar's controls of the addon: whether every motion-control scene of the story plays as cuts, as a
 * reader who asked for reduced motion sees it, and whether every scene works only near the viewport, whatever
 * the scene's own props say; left at their defaults, each scene and the reader's system decide. And whether
 * each scene shows its own player in the frame as well as in the Motion panel: off at its default, so the
 * panel is the one player. Each control is locked on its own, with the reason in its tooltip: when the story
 * sets its global, or while a scene records.
 */
const Tool = ({
  globals,
  locked = {},
  onChange,
  className,
  style,
  ...rest
}: ToolProps) => {
  const reducedMotion = globals.motionReducedMotion ?? "user";
  const lazy = globals.motionLazy ?? "scene";
  const framePlayer = globals.motionFramePlayer === "shown";
  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={{ display: "flex", alignItems: "center", gap: 2, ...style }}
      {...rest}
    >
      <Select
        ariaLabel="Motion"
        tooltip={`Reduced motion for motion-control scenes only, not the CSS prefers-reduced-motion${because(locked.motionReducedMotion)}`}
        icon={<AccessibilityIcon />}
        disabled={locked.motionReducedMotion !== undefined}
        defaultOptions={reducedMotion}
        options={REDUCED_MOTION_OPTIONS}
        onSelect={(value) =>
          onChange({ [KEY_REDUCED_MOTION]: value as ReducedMotionSetting })
        }
      />
      <Select
        ariaLabel="Where scenes play"
        tooltip={`Where motion-control scenes play${because(locked.motionLazy)}`}
        icon={<EyeIcon />}
        disabled={locked.motionLazy !== undefined}
        defaultOptions={lazy}
        options={LAZY_OPTIONS}
        onSelect={(value) => onChange({ [KEY_LAZY]: value as LazySetting })}
      />
      <ToggleButton
        variant="ghost"
        padding="small"
        ariaLabel="Player in the frame"
        tooltip={`Each scene's own controls and menu in the frame, beside the Motion panel${because(locked.motionFramePlayer)}`}
        pressed={framePlayer}
        disabled={locked.motionFramePlayer !== undefined}
        onClick={() =>
          onChange({ [KEY_FRAME_PLAYER]: framePlayer ? "hidden" : "shown" })
        }
      >
        <PlayHollowIcon />
      </ToggleButton>
    </div>
  );
};

export default Tool;
