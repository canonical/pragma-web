import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { expect, userEvent } from "storybook/test";
import "./RequestStack.js";
import type { RequestStackProps, RequestStep } from "./types.js";

const steps: RequestStep[] = [
  { from: "Planner", to: "API", label: "Schedule a pickup reminder" },
  {
    from: "API",
    to: "Store",
    label: "Save the task and its reminder together",
  },
  {
    from: "API",
    to: "Queue",
    label: "Enqueue after commit",
    note: "A worker can now read the saved task.",
  },
  { from: "Queue", to: "Worker", label: "Deliver a batch of up to five" },
  { from: "Worker", to: "Provider", label: "Send a notification at 11:15" },
  {
    from: "Provider",
    to: "Worker",
    label: "Confirm delivery",
    kind: "response",
  },
  { from: "Worker", to: "Store", label: "Write the result" },
  { from: "Worker", label: "Record duration and outcome" },
  {
    from: "Worker",
    to: "Queue",
    label: "Report failed messages",
    kind: "response",
  },
  {
    from: "Queue",
    to: "Dead letters",
    label: "Move messages after three attempts",
  },
  {
    from: "Dead letters",
    label: "Notify the operator",
    note: "Include the message identifier so it can be traced.",
  },
];

const meta = {
  title: "Visualisations/Request stack",
  component: "desk-request-stack",
  args: {
    label: "Schedule a task reminder",
    steps,
    view: "sequence",
    layers: [],
  },
  argTypes: {
    view: { control: "inline-radio", options: ["sequence", "transcript"] },
    steps: { control: "object" },
    layers: { control: "object" },
  },
  render: (args) => html`<div style="padding:clamp(12px,3vw,48px)">
    <desk-request-stack .label=${args.label} .steps=${args.steps} .layers=${args.layers} .view=${args.view}></desk-request-stack>
  </div>`,
} satisfies Meta<RequestStackProps>;
export default meta;
type Story = StoryObj<RequestStackProps>;

export const Default: Story = {};
export const Transcript: Story = { args: { view: "transcript" } };
export const FromHtml: Story = {
  render: () => html`<desk-request-stack label="Read a task list">
    <ol>
      <li>Planner → App: open a task list</li>
      <li>App → Store: request scheduled tasks</li>
      <li>Store ⇢ App: return the first ten rows</li>
      <li>App: draw the list</li>
      <li>Note: the rest of the list loads on demand.</li>
    </ol>
  </desk-request-stack>`,
  play: async ({ canvasElement }) => {
    const stack = canvasElement.querySelector("desk-request-stack");
    if (!stack) throw new Error("Missing request stack");
    await stack.updateComplete;
    const transcript = stack.shadowRoot?.querySelector(
      "nav button:last-of-type",
    );
    if (!transcript) throw new Error("Missing transcript button");
    await userEvent.click(transcript);
    await expect(
      stack.shadowRoot?.querySelector(".transcript")?.textContent,
    ).toContain("Store answers App");
  },
};
