// The manager runs Storybook's own React, which this package's `react/jsx-runtime` does not match, so JSX here
// compiles to `createElement` of the React the manager provides.
/** @jsxRuntime classic */
/** @jsx React.createElement */
import * as React from "react";
import { AddonPanel } from "storybook/internal/components";
import { addons, types, useChannel, useGlobals } from "storybook/manager-api";
import {
  ADDON_ID,
  EVENT_COMMAND,
  EVENT_RECORDING,
  EVENT_REQUEST,
  EVENT_SCENES,
  KEY_LAZY,
  KEY_REDUCED_MOTION,
  LINT_PANEL_ID,
  PANEL_ID,
  TOOL_ID,
} from "./constants.js";
import {
  type Command,
  LintPanel,
  Panel,
  type Recording,
  type SceneReport,
  type Setting,
  Tool,
} from "./lib/index.js";

/** The panel, told by the preview where the story's scenes are, and telling it what the reader asks. */
const PlayerPanel = ({ active }: { active: boolean }) => {
  const [reports, setReports] = React.useState<SceneReport[]>([]);
  const [recording, setRecording] = React.useState<Recording>();
  const emit = useChannel({
    [EVENT_SCENES]: setReports,
    [EVENT_RECORDING]: setRecording,
  });
  // The preview may have told of its scenes before the panel was there to hear it.
  React.useEffect(() => {
    emit(EVENT_REQUEST);
  }, [emit]);
  return (
    <AddonPanel active={active}>
      <Panel
        reports={reports}
        recording={recording}
        onCommand={(command: Command) => emit(EVENT_COMMAND, command)}
      />
    </AddonPanel>
  );
};

/** The lint panel, told by the preview what the story's casts are. */
const CastsPanel = ({ active }: { active: boolean }) => {
  const [reports, setReports] = React.useState<SceneReport[]>([]);
  const emit = useChannel({ [EVENT_SCENES]: setReports });
  React.useEffect(() => {
    emit(EVENT_REQUEST);
  }, [emit]);
  return (
    <AddonPanel active={active}>
      <LintPanel reports={reports} />
    </AddonPanel>
  );
};

/** The toolbar's controls, held in Storybook's globals so the preview reads them. */
const Toolbar = () => {
  const [globals, updateGlobals] = useGlobals();
  return (
    <Tool
      reducedMotion={(globals[KEY_REDUCED_MOTION] as Setting) ?? "default"}
      lazy={(globals[KEY_LAZY] as Setting) ?? "default"}
      onChange={(key, setting) => updateGlobals({ [key]: setting })}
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
    render: ({ active }) => <PlayerPanel active={Boolean(active)} />,
  });
  addons.add(LINT_PANEL_ID, {
    type: types.PANEL,
    title: "Motion lint",
    match: isStory,
    render: ({ active }) => <CastsPanel active={Boolean(active)} />,
  });
});
