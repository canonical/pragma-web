import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./Search.js";

const meta = {
  title: "Desk/Search",
  render: () =>
    html`<div style="padding:2rem"><desk-search .items=${[{ label: "Plan Chart", url: "#plan" }, { label: "Gallery", url: "#gallery" }]} .provider=${async (query: string) => [{ label: "Search documentation", url: "#guide", description: "Find " + query + " in the guide" }]}></desk-search></div>`,
} satisfies Meta;
export default meta;
export const Default: StoryObj<typeof meta> = {};
