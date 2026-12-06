// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */
// biome-ignore lint/correctness/noUnusedImports: the JSX below compiles to `React.createElement`, by the pragma above.
import * as React from "react";
import { EmptyTabContent } from "storybook/internal/components";
import { useLint } from "../hooks/index.js";
import type { LintPanelProps } from "./types.js";

const componentCssClassName = "ds motion-control-lint";

/**
 * The checker of the addon: what cannot be played in the casts of the story's scenes, and what a reviewer
 * would question, line by line as the command-line checker prints it, with a last line that counts. Each scene
 * is checked against the frames its own figure puts on the page.
 */
const LintPanel = ({ reports, className, style, ...rest }: LintPanelProps) => {
  const { lines } = useLint(reports);
  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={{ padding: 16, ...style }}
      {...rest}
    >
      {reports.length === 0 ? (
        <EmptyTabContent title="No motion scene in this story." />
      ) : (
        <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
          {lines.join("\n")}
        </pre>
      )}
    </div>
  );
};

export default LintPanel;
