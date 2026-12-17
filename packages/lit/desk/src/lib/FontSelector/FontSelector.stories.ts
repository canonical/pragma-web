import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./FontSelector.js";

const meta = {
  title: "Desk/FontSelector",
  render: () =>
    html`<div style="padding:2rem"><desk-font-selector local storage-key="desk-story"></desk-font-selector></div>`,
} satisfies Meta;
export default meta;
export const Default: StoryObj<typeof meta> = {};
