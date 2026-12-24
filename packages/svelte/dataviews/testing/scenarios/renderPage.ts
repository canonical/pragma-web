import { render } from "svelte/server";
import Page from "./Page.svelte";
import type { ScenarioSetup } from "./types.js";

/**
 * Render a scenario's page as a server sends it.
 *
 * @param setup - The page a scenario asks for.
 * @returns The page's markup, with the marks hydration reads.
 */
export default function renderPage(setup: ScenarioSetup): string {
  return render(Page, { props: setup }).body;
}
