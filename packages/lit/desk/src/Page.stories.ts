import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./lib/Menu/Menu.js";
import { enhancePage } from "./utilities/page.js";

const menu = [
  { label: "Overview", url: "#overview" },
  {
    label: "Studio",
    url: "#studio",
    items: [{ label: "Frame studies", url: "#frames" }],
  },
  { label: "Plan", url: "#plan" },
];
let cleanup: (() => void) | undefined;
const meta = {
  title: "Desk/Page",
  render: () => html`
<div class="desk desk-shell">
 <desk-menu .items=${menu} searchable storage-key="desk-story-pages" label="All pages">
   <strong slot="title">Studio notes</strong><small slot="footer">Made with Pragma Desk</small>
 </desk-menu>
 <div class="desk-page-body">
 <header class="desk-bar">
   <nav data-breadcrumbs aria-label="Breadcrumb">Studio notes</nav>
   <label><input type="checkbox" data-desk-grid> Grid <output data-columns></output></label>
   <select aria-label="Color mode" data-desk-pref="mode"><option value="auto">System</option><option value="light">Light</option><option value="dark">Dark</option></select>
   <select aria-label="Font" data-desk-pref="font"><option value="sans">Default</option><option value="serif">Serif</option><option value="monospace">Mono</option></select>
 </header>
 <div class="desk-canvas" tabindex="0" role="region" aria-label="Page">
 <div class="desk-grid"><main>
   <header class="desk-header" id="overview">
     <div><h1>Building a desk</h1><p>Keep the pages readable on disk. Introduce a shared element only when the interaction warrants it.</p></div>
     <dl><div><dt>Desk</dt><dd>102</dd></div><div><dt>State</dt><dd>In review</dd></div><div><dt>Owner</dt><dd>Design</dd></div></dl>
   </header>
   <section id="studio"><h2>Reading order</h2><p>Turn on the grid, collapse the menu or try another font. The text starts at the same left edge as the cards. With twelve tracks there is room for metadata beside it.</p></section>
   <div class="desk-cards" id="frames">
     ${["Wall", "Pairs", "Study"].map((name, i) => html`<article style="border-top:1px solid var(--color-border-muted,#8886);padding-top:1rem"><small>0${i + 1}</small><h2>${name}</h2><p>${["Scan a collection of works of different sizes.", "Compare a still with the action it leads to.", "Read the notes beside one large drawing."][i]}</p></article>`)}
   </div>
   <section id="plan"><h2>Before the next review</h2><p>Open the same page on a phone and check that all controls remain reachable. Use the <a href="#overview">overview</a> to return to the start.</p></section>
 </main></div></div></div></div>`,
  beforeEach: () => () => cleanup?.(),
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>(".desk-shell");
    if (page) cleanup = enhancePage(page, "storybook");
  },
} satisfies Meta;
export default meta;
export const Complete: StoryObj<typeof meta> = {};
