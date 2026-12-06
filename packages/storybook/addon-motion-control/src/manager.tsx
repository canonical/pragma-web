// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */
// biome-ignore lint/correctness/noUnusedImports: the JSX below compiles to `React.createElement`, by the pragma above.
import * as React from "react";
import { AddonPanel } from "storybook/internal/components";
import { addons, types, useGlobals } from "storybook/manager-api";
import {
  ADDON_ID,
  GLOBAL_KEY,
  LINT_PANEL_ID,
  PANEL_ID,
  PARAM_KEY,
  TOOL_ID,
} from "./constants.js";
// Each from its own folder, never through `lib/index.js`, so the manager's bundle holds no preview code.
import { useScenes } from "./lib/hooks/index.js";
import { LintPanel } from "./lib/LintPanel/index.js";
import { LintTitle } from "./lib/LintTitle/index.js";
import { Panel } from "./lib/Panel/index.js";
import { Tool } from "./lib/Tool/index.js";
import type { MotionGlobals } from "./lib/types.js";

/** The panel, while it is shown: told by the preview where the story's scenes are, and telling it what the reader asks. */
const PlayerPanel = () => {
  const { reports, ticks, recording, command } = useScenes("panel", {
    ticks: true,
  });
  return (
    <Panel
      reports={reports}
      ticks={ticks}
      recording={recording}
      onCommand={command}
    />
  );
};

/** The lint panel, while it is shown: told by the preview what the story's casts are. */
const CastsPanel = () => {
  const { reports } = useScenes("lint");
  return <LintPanel reports={reports} />;
};

/** The lint panel's title, which counts what the check found whether the panel is shown or not. */
const CastsTitle = () => {
  const { reports } = useScenes("lint-title");
  return <LintTitle reports={reports} />;
};

/** The toolbar's controls, held in Storybook's global, which a story may set itself. */
const Toolbar = () => {
  const [globals, updateGlobals, storyGlobals] = useGlobals();
  return (
    <Tool
      globals={(globals[GLOBAL_KEY] as MotionGlobals | undefined) ?? {}}
      locked={storyGlobals?.[GLOBAL_KEY] !== undefined}
      onChange={(next) => updateGlobals({ [GLOBAL_KEY]: next })}
    />
  );
};

const isStory = ({ viewMode }: { viewMode?: string }): boolean =>
  viewMode === "story";

addons.register(ADDON_ID, () => {
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: "Motion",
    match: isStory,
    render: () => <Toolbar />,
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: "Motion",
    match: isStory,
    paramKey: PARAM_KEY,
    // A panel that is not shown neither listens nor draws.
    render: ({ active }) => (
      <AddonPanel active={Boolean(active)}>
        {active ? <PlayerPanel /> : <span />}
      </AddonPanel>
    ),
  });
  addons.add(LINT_PANEL_ID, {
    type: types.PANEL,
    title: CastsTitle,
    match: isStory,
    paramKey: PARAM_KEY,
    render: ({ active }) => (
      <AddonPanel active={Boolean(active)}>
        {active ? <CastsPanel /> : <span />}
      </AddonPanel>
    ),
  });
});
