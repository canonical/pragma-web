import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./GridToggle.js";

const meta = {
  title: "Desk/GridToggle",
  render: () =>
    html`<div style="padding:2rem"><desk-grid-toggle for="canvas"></desk-grid-toggle><section style="display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;height:12rem" id="canvas">Inspect the columns</section></div>`,
} satisfies Meta;
export default meta;
export const Default: StoryObj<typeof meta> = {};
