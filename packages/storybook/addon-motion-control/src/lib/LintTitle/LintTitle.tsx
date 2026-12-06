// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */
// biome-ignore lint/correctness/noUnusedImports: the JSX below compiles to `React.createElement`, by the pragma above.
import * as React from "react";
import { Badge } from "storybook/internal/components";
import { useLint } from "../hooks/index.js";
import type { LintTitleProps } from "./types.js";

const componentCssClassName = "ds motion-control-lint-title";

/**
 * The lint panel's title: its name, and how many errors and warnings the check of the story's casts found, red
 * when any is an error. Nothing is counted when nothing is found.
 */
const LintTitle = ({ reports, className, style, ...rest }: LintTitleProps) => {
  const { errors, warnings } = useLint(reports);
  const found = errors + warnings;
  return (
    <span
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={{ display: "inline-flex", alignItems: "center", gap: 6, ...style }}
      {...rest}
    >
      Motion lint
      {found > 0 && (
        <Badge compact status={errors > 0 ? "negative" : "warning"}>
          {found}
        </Badge>
      )}
    </span>
  );
};

export default LintTitle;
