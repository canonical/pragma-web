import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import menu from "../Menu/Menu.anatomy.yaml?raw";
import planChart from "../PlanChart/PlanChart.anatomy.yaml?raw";
import "./AnatomyStack.js";

// Authored anatomies copied from the design system, keyed by their file name.
const examples = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>("./examples/*.yaml", {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  ).map(([path, text]) => [path.split("/").at(-1)?.replace(".yaml", ""), text]),
);
const example = (name: string): Story => ({
  args: { view: "2d", source: examples[name] },
});

import type Component from "./AnatomyStack.js";

const meta = {
  title: "_work_in_progress/Desk/AnatomyStack",
  component: "desk-anatomy-stack",
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  argTypes: {
    view: { control: "inline-radio", options: ["2d", "3d"] },
    explode: { control: { type: "range", min: 0, max: 1, step: 0.01 } },
  },
  args: { view: "2d", explode: 0.6, source: menu },
  render: ({ view, explode, source }) =>
    html`<desk-anatomy-stack style="block-size:100dvh;padding:1rem;box-sizing:border-box" view=${view} .explode=${explode} .source=${source}></desk-anatomy-stack>`,
} satisfies Meta<Component>;
export default meta;
type Story = StoryObj<Component>;

/** The conventional view: a flat sheet of nested boxes, seen from the front. Press 3D to separate it. */
export const Menu: Story = {};

/** In 3D the pointer orbits the middle of the stack. The centre of the canvas looks straight on and an edge looks almost side on. */
export const Orbit: Story = { args: { view: "3d" } };

/** A deep anatomy. Each nesting level floats one step above its parent. */
export const PlanChart: Story = { args: { view: "3d", source: planChart } };

/** JSON works too, as text or as a parsed object. */
export const Json: Story = {
  args: {
    source: JSON.stringify({
      node: {
        uri: "global.component.card",
        styles: { "layout.type": "flex", "layout.direction": "column" },
        edges: [
          {
            node: { role: "thumbnail" },
            relation: { slotName: "thumbnail", cardinality: "0..1" },
          },
          {
            node: {
              role: "content",
              edges: [
                { node: { role: "title" }, relation: { cardinality: "1" } },
                {
                  node: { role: "tag" },
                  relation: { slotName: "tags", cardinality: "0..*" },
                },
              ],
            },
            relation: { cardinality: "1" },
          },
          {
            node: { role: "actions" },
            relation: { slotName: "actions", cardinality: "0..1" },
          },
        ],
      },
    }),
  },
};

/** Scroll the page. The layers come apart as the drawing rises through the viewport. */
export const Scroll: Story = {
  render: ({ source }) =>
    html`<p style="block-size:90vh">Scroll down.</p>
      <desk-anatomy-stack view="3d" scroll .source=${source}></desk-anatomy-stack>
      <p style="block-size:120vh"></p>`,
};

/** An inline flexbox: round corners, hugging its content, its children in a row. */
export const Button: Story = example("global.component.button");

/** A grid of four stacked sections. */
export const Card: Story = example("global.component.card");

/** A row of tabs inside a block. */
export const Tabs: Story = example("global.component.tabs");

/** An inline list with separators. */
export const Breadcrumbs: Story = example("global.component.breadcrumbs");

/** A fixed, inline-block part: tagged with its position and drawn with round corners. */
export const Tooltip: Story = example("global.component.tooltip");

/** A header row above a content region. */
export const AccordionItem: Story = example(
  "global.subcomponent.accordion-item",
);

/** A field's row of prefix, value and suffix. */
export const TextInput: Story = example("global.subcomponent.text_input");

/** A grid with columns and placed cells. */
export const TimelineEvent: Story = example(
  "global.subcomponent.timeline-event",
);

/** Nested groups of fields with field gaps. */
export const ChoicesField: Story = example("global.component.choices_field");

/** A page section: a column, a header row spread apart, and a card grid. */
export const BlogSection: Story = example(
  "sites_webcomponentsprototype.pattern.blog_section",
);

/** An application-tier component. */
export const RenameHeader: Story = example("apps_lxd.component.rename_header");
