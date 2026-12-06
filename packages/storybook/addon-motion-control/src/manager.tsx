// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */
// biome-ignore lint/correctness/noUnusedImports: the JSX below compiles to `React.createElement`, by the pragma above.
import * as React from "react";
import { AddonPanel } from "storybook/internal/components";
import { addons, types, useGlobals, useParameter } from "storybook/manager-api";
import {
  ADDON_ID,
  GLOBAL_KEY,
  LINT_PANEL_ID,
  PANEL_ID,
  PARAM_KEY,
  TOOL_ID,
} from "./constants.js";
// Each from its own folder, never through `lib/index.js`, so the manager's bundle holds no preview code.
import { usePanelShown, useScenes } from "./lib/hooks/index.js";
import { LintPanel } from "./lib/LintPanel/index.js";
import { LintTitle } from "./lib/LintTitle/index.js";
import { Panel } from "./lib/Panel/index.js";
import { Tool } from "./lib/Tool/index.js";
import type {
  MotionControlGlobals,
  MotionControlParameters,
} from "./lib/types.js";

/** The player, while it is in view: told by the preview where the story's scenes are, and telling it what the reader asks. */
const PlayerPanel = () => {
  const { reports, ticks, recording, unsupported, command } = useScenes(
    "panel",
    { ticks: true },
  );
  return (
    <Panel
      reports={reports}
      ticks={ticks}
      recording={recording}
      unsupported={unsupported}
      onCommand={command}
    />
  );
};

/** The lint panel, while it is in view: told by the preview what the story's casts are. */
const CastsPanel = () => {
  const { reports } = useScenes("lint");
  return <LintPanel reports={reports} />;
};

/** The lint panel's title, which counts what the check found whether the panel is in view or not. */
const CastsTitle = () => {
  const { reports } = useScenes("lint-title");
  return <LintTitle reports={reports} />;
};

/**
 * A panel's place. Storybook draws every panel at once and tells each it is active, so the content is drawn,
 * and listens, only while the panel is the one in view.
 */
const Slot = ({
  id,
  active,
  children,
}: {
  id: string;
  active: boolean;
  children: Parameters<typeof AddonPanel>[0]["children"];
}) => {
  const shown = usePanelShown(id) && active;
  return <AddonPanel active={active}>{shown ? children : <span />}</AddonPanel>;
};

/**
 * The toolbar's control, held in the addon's Storybook global. It is locked while the story sets the global
 * itself, and while a scene records; it is gone for a story that switches the addon off.
 */
const Toolbar = () => {
  const [globals, updateGlobals, storyGlobals = {}] = useGlobals();
  const { disable } = useParameter<
    NonNullable<MotionControlParameters[typeof PARAM_KEY]>
  >(PARAM_KEY, {});
  const { recording } = useScenes("tool", { active: false });
  if (disable) return null;
  const setting = (globals as MotionControlGlobals)[GLOBAL_KEY];
  const busy = recording !== undefined && recording.outcome === undefined;
  return (
    <Tool
      reducedMotion={setting?.reducedMotion}
      locked={
        storyGlobals[GLOBAL_KEY] !== undefined
          ? "set by the story"
          : busy
            ? "held while a scene records"
            : undefined
      }
      onChange={(reducedMotion) =>
        updateGlobals({ [GLOBAL_KEY]: { ...setting, reducedMotion } })
      }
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
    render: ({ active }) => (
      <Slot id={PANEL_ID} active={Boolean(active)}>
        <PlayerPanel />
      </Slot>
    ),
  });
  addons.add(LINT_PANEL_ID, {
    type: types.PANEL,
    title: CastsTitle,
    match: isStory,
    paramKey: PARAM_KEY,
    render: ({ active }) => (
      <Slot id={LINT_PANEL_ID} active={Boolean(active)}>
        <CastsPanel />
      </Slot>
    ),
  });
});
