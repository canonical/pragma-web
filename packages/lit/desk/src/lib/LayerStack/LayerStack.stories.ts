import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./LayerStack.js";
import type { LayerStackProps, ModelLayer } from "./types.js";

const layers: ModelLayer[] = [
  {
    id: "constitution",
    label: "Constitution",
    subtitle: "principles",
    tag: "External foundation",
    meta: "Principles I–XIII · Strength of grounding",
    description:
      "The constitution supplies the shared principles. A promise can draw on several principles. Each link records how strongly the principle supports it and exposes gaps.",
    down: "grounds",
    up: "grounded in",
  },
  {
    id: "promises",
    label: "Promises",
    subtitle: "human intent",
    tag: "Plain language",
    meta: "Audience · Coverage · Grounding",
    description:
      "A promise says what users, teams or contributors can do. For example, a keyboard user can complete the same task as someone using a pointer.",
    down: "refined by",
    up: "refines",
  },
  {
    id: "criteria",
    label: "Criteria",
    subtitle: "release truth",
    tag: "Pass or fail",
    meta: "Release verdict · Required version",
    description:
      "A criterion turns a promise into a fact about a release. Every action in the menu must be reachable by keyboard. Once a release meets that requirement, later releases must keep it.",
    down: "enforced by",
    up: "enforces",
  },
  {
    id: "techniques",
    label: "Techniques",
    subtitle: "machine checks",
    tag: "Automated evidence",
    meta: "Executable check · Known failures",
    description:
      "A browser test opens the menu and visits every action using the keyboard. To prove the test catches a regression, first run it against a menu with an unreachable action.",
  },
];
const meta = {
  title: "Visualisations/Layer stack",
  component: "desk-layer-stack",
  args: { label: "Quality contracts", layers },
  argTypes: { layers: { control: "object" }, selected: { control: "text" } },
  render: (
    args,
  ) => html`<div style="max-width:76rem;margin-inline:auto;padding:clamp(12px,3vw,48px)">
 <desk-layer-stack .label=${args.label} .layers=${args.layers} .selected=${args.selected}></desk-layer-stack></div>`,
} satisfies Meta<LayerStackProps>;
export default meta;
type Story = StoryObj<LayerStackProps>;
export const SemanticModel: Story = {};
export const TokenResolution: Story = {
  args: {
    label: "How a button gets its colour",
    selected: "semantic",
    layers: [
      {
        id: "palette",
        label: "Palette",
        subtitle: "raw values",
        description: "The palette defines the available shades of blue.",
        down: "supplies",
        up: "draws on",
      },
      {
        id: "semantic",
        label: "Semantic tokens",
        subtitle: "intent",
        description:
          "A semantic token chooses the shade for a primary action in each colour mode.",
        down: "styles",
        up: "uses",
      },
      {
        id: "button",
        label: "Button",
        subtitle: "component",
        description:
          "The button reads the action token. Changing mode updates its background without changing its markup.",
      },
    ],
  },
};
export const Fallback: Story = {
  render: () =>
    html`<desk-layer-stack><p>A promise is refined by a criterion, which is enforced by a technique.</p></desk-layer-stack>`,
};
