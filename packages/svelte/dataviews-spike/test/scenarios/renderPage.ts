import type { Scenario } from "@canonical/dataviews-core/testing";
import { render } from "svelte/server";
import Page from "./Page.svelte";

/** A scenario's page as the server sends it. */
export default function renderPage(
  props: Parameters<Parameters<Scenario["run"]>[0]>[0],
): string {
  return render(Page, { props }).body;
}
