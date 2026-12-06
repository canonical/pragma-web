// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

import { AccessibilityIcon, EyeIcon } from "@storybook/icons";
// biome-ignore lint/correctness/noUnusedImports: the JSX below compiles to `React.createElement`, by the pragma above.
import * as React from "react";
import { Select } from "storybook/internal/components";
import { KEY_LAZY, KEY_REDUCED_MOTION, SETTINGS } from "../../constants.js";
import type { Setting } from "../types.js";
import type { ToolProps } from "./types.js";

const componentCssClassName = "motion-control-tool";

const REDUCED_MOTION_TITLES: Record<Setting, string> = {
  default: "System motion",
  on: "Reduced motion",
  off: "Full motion",
};

const LAZY_TITLES: Record<Setting, string> = {
  default: "As each scene says",
  on: "Only near the viewport",
  off: "Everywhere",
};

/**
 * The toolbar's controls of the addon: whether every scene of the story plays as cuts, as a reader who asked
 * for reduced motion sees it, and whether every scene works only near the viewport. Each shows its setting;
 * left at their defaults, each scene and the reader's system decide.
 */
const Tool = ({
  reducedMotion,
  lazy,
  onChange,
  className,
  style,
  ...rest
}: ToolProps) => (
  <div
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    style={{ display: "flex", alignItems: "center", gap: 2, ...style }}
    {...rest}
  >
    <Select
      ariaLabel="Motion"
      tooltip="Reduced motion"
      icon={<AccessibilityIcon />}
      defaultOptions={reducedMotion}
      options={SETTINGS.map((value) => ({
        value,
        title: REDUCED_MOTION_TITLES[value],
      }))}
      onSelect={(value) => onChange(KEY_REDUCED_MOTION, value as Setting)}
    />
    <Select
      ariaLabel="Where scenes play"
      tooltip="Where scenes play"
      icon={<EyeIcon />}
      defaultOptions={lazy}
      options={SETTINGS.map((value) => ({ value, title: LAZY_TITLES[value] }))}
      onSelect={(value) => onChange(KEY_LAZY, value as Setting)}
    />
  </div>
);

export default Tool;
