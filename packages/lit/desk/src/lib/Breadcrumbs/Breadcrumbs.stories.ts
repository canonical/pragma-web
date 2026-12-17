import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./Breadcrumbs.js";

const meta = {
  title: "Desk/Breadcrumbs",
  render: () =>
    html`<div style="padding:2rem"><desk-breadcrumbs><a href="#home">Projects</a><span>Release notes</span></desk-breadcrumbs></div>`,
} satisfies Meta;
export default meta;
export const Default: StoryObj<typeof meta> = {};
