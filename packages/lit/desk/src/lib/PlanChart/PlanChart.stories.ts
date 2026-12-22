import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { expect, userEvent } from "storybook/test";
import { componentReleases, instrument } from "./portfolios.example.js";
import "./PlanChart.js";
import type { PlanChartProps, PlanTask } from "./types.js";

const tasks: PlanTask[] = [
  {
    id: "D1",
    period: "0.1",
    label: "Confirm the reader’s question",
    kind: "decision",
    band: "Design",
    state: "done",
  },
  {
    id: "D2",
    period: "0.2",
    label: "Choose a compact legend",
    pullRequest: "https://github.com/canonical/pragma-web/pull/1927",
    kind: "design",
    band: "Design",
    needs: ["D1"],
    state: "doing",
    duration: 2,
    description:
      "Compare short captions with a side legend. Keep the work and its source together when the page narrows.",
  },
  {
    id: "D3",
    period: "0.3",
    label: "Approve accessible names",
    acceptanceCriteria: [
      "The play button announces its action and target.",
      "Each frame has a unique accessible name.",
    ],
    kind: "decision",
    band: "Design",
    needs: ["D2"],
    state: "owner",
    description:
      "Choose what a screen reader announces before playing an example.",
  },
  {
    id: "C1",
    period: "0.1",
    label: "Create a local build",
    kind: "infra",
    band: "Components",
    state: "done",
  },
  {
    id: "C2",
    period: "0.2",
    label: "Load examples from disk",
    band: "Components",
    needs: ["C1"],
    state: "doing",
  },
  {
    id: "C3",
    period: "0.3",
    label: "Implement the frame",
    band: "Components",
    needs: ["D2", "C2"],
    duration: 4,
  },
  {
    id: "Q1",
    period: "0.2",
    label: "Assemble visual fixtures",
    band: "Review",
    kind: "experiment",
    needs: ["C1"],
  },
  {
    id: "Q2",
    period: "0.3",
    label: "Verify keyboard controls",
    band: "Review",
    kind: "pull-request",
    needs: ["D3", "C3", "Q1"],
    duration: 2,
  },
];

const meta = {
  title: "Visualisations/Plan chart",
  component: "desk-plan-chart",
  argTypes: {
    view: {
      control: "inline-radio",
      options: ["graph", "steps", "now", "table"],
    },
    hideInspector: { control: "boolean" },
    hideDone: { control: "boolean" },
    byPeriod: { control: "boolean" },
    tasks: { control: "object" },
    kinds: { control: "object" },
  },
  args: {
    label: "A gallery for reviewers",
    tasks,
    byPeriod: false,
    hideInspector: false,
    view: "graph",
    hideDone: false,
    kinds: {},
  },
  render: (args) => html`<div style="padding:clamp(12px,3vw,48px)">
    <desk-plan-chart id="review-plan" .label=${args.label} .tasks=${args.tasks} .kinds=${args.kinds}
      .hideInspector=${args.hideInspector} .view=${args.view} .hideDone=${args.hideDone} .byPeriod=${args.byPeriod}></desk-plan-chart>
  </div>`,
} satisfies Meta<PlanChartProps>;

export default meta;
type Story = StoryObj<PlanChartProps>;

/** Select work in the graph and inspect it from another view. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const chart = canvasElement.querySelector("desk-plan-chart");
    if (!chart) throw new Error("Missing chart");
    await chart.updateComplete;
    const nodes =
      chart.shadowRoot?.querySelectorAll<HTMLButtonElement>(".node");
    if (!nodes) throw new Error("Missing tasks");
    const task = Array.from(nodes).find(
      (n) => n.title === "Choose a compact legend",
    );
    if (!task) throw new Error("Missing design task");
    await userEvent.click(task);
    await expect(chart.shadowRoot?.querySelector("aside h3")?.textContent).toBe(
      "Choose a compact legend",
    );
  },
};

/** Numeric release labels stay distinct. Independent work shares a column. */
export const Versions: Story = {
  args: {
    byPeriod: true,
    label: "Pragma Desk releases",
    tasks: tasks.map((task, i) => ({
      ...task,
      period: ["0.1", "0.2", "0.10", "0.1", "0.2", "0.10", "0.2", undefined][i],
    })),
  },
};
export const Quarters: Story = {
  args: {
    byPeriod: true,
    label: "Gallery delivery",
    tasks: tasks.map((task, i) => ({
      ...task,
      period: ["Q1", "Q2", "Q3", "Q1", "Q1", "Q3", "Q2", "Q3"][i],
    })),
  },
};
/** One column per step and no lines, under the same names as the graph. */
export const Steps: Story = { args: { view: "steps" } };
/** Each period counts its own steps, as in the graph. */
export const StepsByPeriod: Story = { args: { view: "steps", byPeriod: true } };
/** Groups head their bands, as in the graph. Press a group to fold it in both views. */
export const StepsInGroups: Story = {
  args: {
    view: "steps",
    tasks: tasks.map((task) => ({
      ...task,
      groups: task.band === "Design" ? undefined : ["Delivery"],
    })),
  },
};
/** Where the steps do not fit side by side they wrap, each under its own name. */
export const StepsInNarrowSpace: Story = {
  args: { view: "steps", hideInspector: true },
  render: (args) => html`<div style="max-width:20rem">
    <desk-plan-chart .label=${args.label} .tasks=${args.tasks} .kinds=${args.kinds}
      .hideInspector=${args.hideInspector} .view=${args.view} .hideDone=${args.hideDone} .byPeriod=${args.byPeriod}></desk-plan-chart>
  </div>`,
};
export const WhatNow: Story = { args: { view: "now", hideDone: true } };

export const CustomKinds: Story = {
  args: {
    label: "Documentation release",
    tasks: [
      {
        id: "E1",
        label: "Request a technical review",
        kind: "editorial",
        band: "Writing",
        state: "doing",
      },
      {
        id: "E2",
        label: "Test examples against the build",
        kind: "code",
        band: "Checking",
        needs: ["E1"],
      },
      {
        id: "E3",
        label: "Sign off the final copy",
        kind: "decision",
        band: "Writing",
        needs: ["E2"],
      },
    ],
    kinds: {
      editorial: {
        label: "Editorial",
        symbol: "¶",
        color: "light-dark(#854717,#ffbe91)",
      },
      code: { label: "Verification", symbol: "✓" },
    },
  },
};

// Nine stages and seven workstreams, with joins between adjacent streams.
const stages = [
  "Scope",
  "Prototype",
  "Review",
  "Implement",
  "Test",
  "Document",
  "Integrate",
  "Verify",
  "Release",
];
const streams = [
  "Reader",
  "Editor",
  "History",
  "Search",
  "Sync",
  "Export",
  "Reports",
];
const largePlan: PlanTask[] = streams.flatMap((band, index) =>
  stages.map((stage, step) => {
    const prefix = band.slice(0, 2).toUpperCase() + index;
    const needs = step ? [`${prefix}.${step}`] : [];
    if (index && step === 6)
      needs.push(
        `${streams[index - 1].slice(0, 2).toUpperCase() + (index - 1)}.6`,
      );
    return {
      id: `${prefix}.${step + 1}`,
      label: `${stage} ${band.toLowerCase()}`,
      band,
      period: "0." + (Math.floor(step / 3) + 1),
      needs,
      kind: step === 1 ? "design" : step === 2 ? "decision" : "code",
      state:
        step < 4
          ? "done"
          : step === 4
            ? index === 0
              ? "owner"
              : "doing"
            : "planned",
    };
  }),
);

export const SixtyThreeTasks: Story = {
  args: {
    label: "Publishing a workspace",
    tasks: largePlan,
    hideInspector: true,
    hideDone: true,
  },
};

export const InvalidDependencies: Story = {
  args: {
    tasks: [
      { id: "A1", label: "Prepare release notes", needs: ["B3"] },
      { id: "B3", label: "Identify changes", needs: ["A1"] },
    ],
  },
};

export const FromHtml: Story = {
  render:
    () => html`<desk-plan-chart id="launch" for="launch-source" label="Enable a region"></desk-plan-chart>
    <table id="launch-source">
      <thead><tr><th>Step</th><th>Status</th></tr></thead>
      <tbody>
        <tr id="R1" data-period="0.1" data-label="Prepare routing" data-band="Network" data-kind="infra" data-needs="">
          <td>Prepare routing<ul data-criteria><li>Requests reach the new region.</li></ul></td><td class="s">Under way</td>
        </tr>
        <tr id="R2" data-period="0.2" data-label="Start the service" data-band="Application" data-needs="R1">
          <td>Start the service</td><td class="s">Proposed</td>
        </tr>
      </tbody>
    </table>`,
};

/** Parallel audio and interface work with joins across a signal chain. */
export const Synthesizer: Story = {
  args: {
    label: "Building a synthesizer · 100 tasks",
    tasks: instrument(),
    hideInspector: true,
  },
};

/** Three shared release decisions, each waiting for twelve component reviews. */
export const ComponentReleases: Story = {
  args: {
    label: "Pragma accessibility programme · 255 tasks",
    tasks: componentReleases(),
    byPeriod: true,
    hideInspector: true,
  },
};

/** A local JSON data block. The chart observes edits to the script text. */
export const FromJson: Story = {
  render:
    () => html`<desk-plan-chart for="plan-data" label="Publish the component guide" by-period></desk-plan-chart>
  <script type="application/json" id="plan-data" .textContent=${JSON.stringify([
    {
      id: "G1",
      label: "Choose examples",
      kind: "decision",
      period: "0.1",
      state: "done",
    },
    {
      id: "G2",
      label: "Build the guide",
      kind: "code",
      period: "0.2",
      state: "doing",
      needs: ["G1"],
      acceptanceCriteria: [
        "The guide opens from disk.",
        "Every example links to its component story.",
      ],
    },
    {
      id: "G3",
      label: "Review navigation",
      kind: "design",
      needs: ["G2"],
      period: "0.2",
    },
  ])}></script>`,
};

const five: PlanTask[] = [
  { id: "S", label: "Agree the scope", kind: "decision", state: "done" },
  { id: "P1", label: "Draw the cover", kind: "design", needs: ["S"] },
  { id: "P2", label: "Write the guide", needs: ["S"], state: "doing" },
  { id: "P3", label: "Record the demo", kind: "experiment", needs: ["S"] },
  { id: "P4", label: "Translate the guide", needs: ["S"] },
  { id: "P5", label: "Build the index", kind: "infra", needs: ["S"] },
  {
    id: "E",
    label: "Publish",
    kind: "decision",
    needs: ["P1", "P2", "P3", "P4", "P5"],
  },
  { id: "T", label: "Announce", kind: "pull-request", needs: ["E", "P2"] },
];
/**
 * Look at the second step: it has five tasks. One column would be five rows
 * tall, so they are set in two columns, like bricks, with the first column
 * half a row lower. Every task then faces a clear way through: the lines into
 * the second column run straight between the tasks of the first.
 *
 * The line from Write the guide to Announce skips a step, so it runs in the
 * channel under the lane. Every line into Publish arrives at one point.
 */
export const StepInTwoColumns: StoryObj<PlanChartProps> = {
  args: {
    label: "A step of five tasks",
    tasks: five,
    selected: "P2",
    hideInspector: true,
  },
};
