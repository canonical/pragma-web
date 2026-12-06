// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */
import * as React from "react";
import lintScenes from "../lintScenes.js";
import type { LintPanelProps } from "./types.js";

const componentCssClassName = "motion-control-lint";

/**
 * The checker of the addon: what cannot be played in the casts of the story's scenes, and what a reviewer
 * would question, line by line as the command-line checker prints it, with a last line that counts.
 */
const LintPanel = ({ reports, className, style, ...rest }: LintPanelProps) => {
  const lines = React.useMemo(() => lintScenes(reports), [reports]);
  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={{ padding: 16, ...style }}
      {...rest}
    >
      {reports.length === 0 ? (
        "No motion scene in this story."
      ) : (
        <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
          {lines.join("\n")}
        </pre>
      )}
    </div>
  );
};

export default LintPanel;
