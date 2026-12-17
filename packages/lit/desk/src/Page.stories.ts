import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./reading.js";

const items = [
  { label: "Overview", url: "#overview" },
  {
    label: "Research",
    url: "#research",
    items: [{ label: "Quick start", url: "#start" }],
  },
];
const meta = {
  title: "Desk/Page",
  render: () => html`
 <div style="display:grid;grid-template-columns:auto minmax(0,1fr);height:100dvh">
 <desk-menu id="navigation" .items=${items} searchable storage-key="desk-story-pages"><strong slot="title">Studio notes</strong></desk-menu>
 <div style="overflow:auto;padding:1rem">
 <header style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap">
 <desk-breadcrumbs for="navigation"><a href="#overview">Overview</a></desk-breadcrumbs>
 <desk-grid-toggle for="canvas"></desk-grid-toggle>
 <desk-font-selector local></desk-font-selector>
 <desk-color-mode></desk-color-mode>
 </header>
 <main id="canvas" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,6rem),1fr));gap:1rem">
 <section style="grid-column:1/-1">
 <h1 id="overview">Studio notes</h1>
 <h2 id="research">Research</h2>
 <p>Inspect the grid or open a section using the menu.</p>
 <h3 id="start">Quick start</h3>
 <p>Press / to search for a page.</p>
 </section></main>
 <desk-outline for="canvas"></desk-outline>
 </div></div>`,
} satisfies Meta;
export default meta;
export const Complete: StoryObj<typeof meta> = {};
