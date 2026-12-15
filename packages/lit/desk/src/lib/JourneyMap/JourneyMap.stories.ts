import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { expect, userEvent } from "storybook/test";
import "./JourneyMap.js";
import type { Journey, JourneyMapProps } from "./types.js";

const journeys: Journey[] = [
  {
    id: "J1",
    label: "Where do I collect the cake?",
    persona: "Organiser",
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
    view: "lines",
  },
  argTypes: {
    view: { control: "inline-radio", options: ["lines", "grid"] },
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

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const map = canvasElement.querySelector("desk-journey-map");
    if (!map) throw new Error("Missing journey map");
    await map.updateComplete;
    const job = map.shadowRoot?.querySelector("li button");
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
