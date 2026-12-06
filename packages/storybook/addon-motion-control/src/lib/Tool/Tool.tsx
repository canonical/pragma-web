// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

import { AccessibilityIcon } from "@storybook/icons";
import * as React from "react";
import { Select } from "storybook/internal/components";
import { REDUCED_MOTION_SETTINGS } from "../../constants.js";
import type { ReducedMotionSetting } from "../types.js";
import type { ToolProps } from "./types.js";

const componentCssClassName = "ds motion-control-tool";

const TITLES: Record<ReducedMotionSetting, string> = {
  user: "System",
  always: "Reduced",
  never: "Full",
};

// The options of the control, made once, so its menu stays open as the reader browses it.
const OPTIONS = REDUCED_MOTION_SETTINGS.map((value) => ({
  value,
  title: TITLES[value],
}));

/**
 * The toolbar's control of the addon: whether every motion-control scene of the story plays as cuts, as a
 * reader who asked for reduced motion sees it, whatever the scene's own props say; left at System, each scene
 * and the reader's system decide. It reads "Motion:" before its setting, so its System is not taken for
 * another control's. It is locked, with the reason in its tooltip, when the story sets the global or while a
 * scene records.
 */
const Tool = ({
  reducedMotion = "user",
  locked,
  onChange,
  className,
  style,
  ...rest
}: ToolProps) => (
  <div
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    style={{ display: "flex", alignItems: "center", ...style }}
    {...rest}
  >
    <Select
      ariaLabel="Reduced motion"
      tooltip={`Reduced motion for motion-control scenes only, not the CSS prefers-reduced-motion${locked ? ` (${locked})` : ""}`}
      icon={
        <React.Fragment>
          <AccessibilityIcon />
          <span>Motion:</span>
        </React.Fragment>
      }
      disabled={locked !== undefined}
      defaultOptions={reducedMotion}
      options={OPTIONS}
      onSelect={(value) => onChange(value as ReducedMotionSetting)}
    />
  </div>
);

export default Tool;
