// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */

import { formatTime } from "@canonical/motion-control/dom";
import { describeAction } from "@canonical/motion-control/moment";
// biome-ignore lint/correctness/noUnusedImports: the JSX below compiles to `React.createElement`, by the pragma above.
import * as React from "react";
import type { StepsProps } from "./types.js";

const componentCssClassName = "motion-control-steps";

/**
 * The steps of a scene, in order: each frame by its name and each interaction by what it is, with the time it
 * starts at and the chapter it opens. The step in view is marked; picking a step goes to its start.
 */
const Steps = ({
  timeline,
  position,
  onSeek,
  className,
  style,
  ...rest
}: StepsProps) => (
  <ol
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    style={{ margin: 0, padding: 0, listStyle: "none", ...style }}
    {...rest}
  >
    {timeline.steps.map((step, index) => {
      const start = timeline.starts.at(index) as number;
      const label =
        "frame" in step ? step.frame : describeAction(step) || "Wait";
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
            aria-current={index === position.index ? "step" : undefined}
            onClick={() => onSeek(start)}
            style={{
              display: "flex",
              gap: 8,
              width: "100%",
              padding: "2px 4px",
              border: 0,
              background:
                index === position.index ? "rgba(0, 0, 0, 0.08)" : "none",
              color: "inherit",
              font: "inherit",
              textAlign: "start",
              fontWeight: "frame" in step ? "bold" : "normal",
              cursor: "pointer",
            }}
          >
            <span style={{ minWidth: 48, opacity: 0.6 }}>
              {formatTime("elapsed", start, timeline.total)}
            </span>
            <span>{label}</span>
            {step.say && <span style={{ opacity: 0.6 }}>{step.say}</span>}
          </button>
        </li>
      );
    })}
  </ol>
);

export default Steps;
