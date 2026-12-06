// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

import { AccessibilityIcon, EyeIcon } from "@storybook/icons";
// biome-ignore lint/correctness/noUnusedImports: the JSX below compiles to `React.createElement`, by the pragma above.
import * as React from "react";
import { Select } from "storybook/internal/components";
import { LAZY_SETTINGS, REDUCED_MOTION_SETTINGS } from "../../constants.js";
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

/**
 * The toolbar's controls of the addon: whether every motion-control scene of the story plays as cuts, as a
 * reader who asked for reduced motion sees it, and whether every scene works only near the viewport, whatever
 * the scene's own props say. Left at their defaults, each scene and the reader's system decide. A story that
 * sets the global itself locks both.
 */
const Tool = ({
  globals,
  locked,
  onChange,
  className,
  style,
  ...rest
}: ToolProps) => {
  const reducedMotion = globals.reducedMotion ?? "user";
  const lazy = globals.lazy ?? "scene";
  const pinned = locked ? " (set by the story)" : "";
  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={{ display: "flex", alignItems: "center", gap: 2, ...style }}
      {...rest}
    >
      <Select
        key={`${reducedMotion}${pinned}`}
        ariaLabel="Motion"
        tooltip={`Reduced motion for motion-control scenes only, not the CSS prefers-reduced-motion${pinned}`}
        icon={<AccessibilityIcon />}
        disabled={locked}
        defaultOptions={reducedMotion}
        options={REDUCED_MOTION_SETTINGS.map((value) => ({
          value,
          title: REDUCED_MOTION_TITLES[value],
        }))}
        onSelect={(value) =>
          onChange({
            ...globals,
            reducedMotion: value as ReducedMotionSetting,
          })
        }
      />
      <Select
        key={`${lazy}${pinned}`}
        ariaLabel="Where scenes play"
        tooltip={`Where motion-control scenes play${pinned}`}
        icon={<EyeIcon />}
        disabled={locked}
        defaultOptions={lazy}
        options={LAZY_SETTINGS.map((value) => ({
          value,
          title: LAZY_TITLES[value],
        }))}
        onSelect={(value) =>
          onChange({ ...globals, lazy: value as LazySetting })
        }
      />
    </div>
  );
};

export default Tool;
