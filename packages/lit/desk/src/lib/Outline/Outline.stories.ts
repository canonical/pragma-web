import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./Outline.js";

const meta = {
  title: "Desk/Outline",
  render: () =>
    html`<div style="padding:2rem"><div id="notes"><h2 id="build">Build</h2><h3 id="verify">Verify the package</h3><h2 id="publish">Publish</h2></div><desk-outline for="notes"></desk-outline></div>`,
} satisfies Meta;
export default meta;
export const Default: StoryObj<typeof meta> = {};
