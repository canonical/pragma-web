// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

import { formatTime } from "@canonical/motion-control/dom";
import * as React from "react";
import { Badge } from "storybook/internal/components";
import { type StorybookTheme, useTheme } from "storybook/theming/emotion";
import nameStep from "../../../nameStep.js";
import type { StepsProps } from "./types.js";

const componentCssClassName = "ds motion-control-steps";

/**
 * The steps of a scene, in order: each frame by its name and each interaction by what it is, with the time it
 * starts at and the chapter it opens. The step in view is marked, and so is a step that waits for the reader;
 * picking a step goes to its start. It draws again only when the step in view changes, not as the scene moves
 * within it.
 */
const Steps = ({
  timeline,
  current,
  awaiting,
  disabled,
  onSeek,
  className,
  style,
  ...rest
}: StepsProps) => {
  const theme = useTheme() as StorybookTheme;
  return (
    <ol
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={{ margin: 0, padding: 0, listStyle: "none", ...style }}
      {...rest}
    >
      {timeline.steps.map((step, index) => {
        const start = timeline.starts.at(index) as number;
        const muted = { color: theme.textMutedColor };
        return (
          // The steps of a scene do not change order, so their place is their identity.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above.
          <li key={index}>
            {step.chapter && (
              <strong style={{ display: "block", marginTop: 8 }}>
                {step.chapter}
              </strong>
            )}
            <button
              type="button"
              aria-current={index === current ? "step" : undefined}
              disabled={disabled}
              onClick={() => onSeek(start)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                width: "100%",
                padding: "2px 4px",
                border: 0,
                borderRadius: theme.appBorderRadius,
                background:
                  index === current ? theme.background.hoverable : "none",
                color: "inherit",
                font: "inherit",
                textAlign: "start",
                fontWeight: "frame" in step ? "bold" : "normal",
                cursor: disabled ? "default" : "pointer",
              }}
            >
              <span style={{ minWidth: 48, ...muted }}>
                {formatTime("elapsed", start, timeline.total)}
              </span>
              <span>{nameStep(step)}</span>
              {step.say && <span style={muted}>{step.say}</span>}
              {index === awaiting && (
                <Badge status="warning">waiting for the reader</Badge>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
};

export default React.memo(Steps);
