import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { expect, userEvent } from "storybook/test";
import "./JourneyMap.js";
import type { Journey, JourneyMapProps } from "./types.js";

const journeys: Journey[] = [
  {
    id: "J1",
    label: "Where do I collect the cake?",
    personas: ["Organiser", "Helper"],
    steps: [
      { job: "Find a task", note: "Start with Saturday’s errands." },
      {
        job: "Open task details",
        note: "Check the address and order number.",
        frame: "#source-frame",
      },
      {
        job: "Add a note",
        note: "Tell the other organisers the cake is ready.",
      },
      { job: "Return to the list" },
    ],
  },
  {
    id: "J2",
    label: "Who can take over the pickup?",
    persona: "Helper",
    proposed: true,
    steps: [
      { job: "Open the shared list" },
      { job: "Open task details", frame: "#source-frame" },
      {
        job: "Reassign the task",
        note: "Ask someone nearby to pick up the order.",
      },
      {
        job: "Open task details",
        note: "Confirm the new assignee.",
        frame: "#source-frame",
      },
    ],
  },
  {
    id: "J3",
    label: "How do I correct a note I wrote earlier?",
    persona: "Organiser",
    steps: [
      { job: "Find a task" },
      { job: "Compare revisions", note: "Check the updated pickup time." },
      { job: "Add a note" },
    ],
  },
];

const meta = {
  title: "Visualisations/Journey map",
  component: "desk-journey-map",
  args: {
    label: "Saturday errands",
    journeys,
    jobs: ["Share a task list"],
    view: "graph",
  },
  argTypes: {
    view: { control: "inline-radio", options: ["graph", "lines", "grid"] },
    journeys: { control: "object" },
    jobs: { control: "object" },
  },
  render: (args) => html`<div style="padding:clamp(12px,3vw,48px)">
    <desk-journey-map .label=${args.label} .journeys=${args.journeys} .jobs=${args.jobs} .view=${args.view}></desk-journey-map>
    <figure id="source-frame" style="margin:3rem 0 0;border-block-start:1px solid currentColor;padding-block:1rem">
      <figcaption>F1 · Collect the birthday cake</figcaption>
      <p>Rose Street Bakery · 11:30</p>
      <p>Show order 382 at the counter. Keep the box flat on the way home.</p>
    </figure>
  </div>`,
} satisfies Meta<JourneyMapProps>;
export default meta;
type Story = StoryObj<JourneyMapProps>;

export const Default: Story = {};
export const Sequences: Story = { args: { view: "lines" } };
export const SharedJob: Story = {
  play: async ({ canvasElement }) => {
    const map = canvasElement.querySelector("desk-journey-map");
    if (!map) throw new Error("Missing journey map");
    await map.updateComplete;
    const job = map.shadowRoot?.querySelector('.job[title="Find a task"]');
    if (!job) throw new Error("Missing job");
    await userEvent.click(job);
    await expect(
      map.shadowRoot?.querySelector('[role="status"]')?.textContent,
    ).toContain("J1, J3");
  },
};
export const Coverage: Story = { args: { view: "grid" } };
export const Unmapped: Story = {
  args: {
    journeys: [],
    jobs: ["Create a task", "Export a list", "Review completed tasks"],
  },
};

/** A larger shared list with handoffs, repeated visits and uncovered jobs. */
export const SharedWorkspace: Story = {
  args: {
    label: "Planning a neighbourhood dinner",
    jobs: ["Print a shopping list", "Archive the event"],
    journeys: [
      ...journeys,
      {
        id: "J4",
        persona: "Organiser",
        label: "Is anything still unclaimed?",
        steps: [
          { job: "Open the shared list" },
          { job: "Filter unassigned tasks" },
          { job: "Open task details" },
          { job: "Reassign the task" },
          { job: "Filter unassigned tasks" },
        ],
      },
      {
        id: "J5",
        persona: "Helper",
        label: "What can I do on the way home?",
        steps: [
          { job: "Filter unassigned tasks" },
          { job: "Claim an errand" },
          { job: "Set a reminder" },
        ],
      },
      {
        id: "J6",
        persona: "Helper",
        label: "How do I show the shopping is done?",
        steps: [
          { job: "Find a task" },
          { job: "Attach the receipt" },
          { job: "Complete the task" },
          { job: "Return to the list" },
        ],
      },
      {
        id: "J7",
        persona: "Treasurer",
        label: "Which expenses can I reimburse?",
        steps: [
          { job: "Open the shared list" },
          { job: "Review completed tasks" },
          { job: "Check receipts" },
          { job: "Record a payment" },
        ],
      },
      {
        id: "J8",
        persona: "Treasurer",
        label: "What if a receipt is missing?",
        proposed: true,
        steps: [
          { job: "Review completed tasks" },
          { job: "Check receipts" },
          { job: "Add a note" },
          { job: "Set a reminder" },
        ],
      },
    ],
  },
};
