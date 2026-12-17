import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./ColorMode.js";

const meta = {
  title: "Desk/ColorMode",
  render: () =>
    html`<div style="padding:2rem"><desk-color-mode storage-key="desk-story"></desk-color-mode></div>`,
} satisfies Meta;
export default meta;
export const Default: StoryObj<typeof meta> = {};
