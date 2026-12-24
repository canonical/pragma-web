import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { connectDataViews } from "../src/lib/server/index.js";
import renderPage, { type PageSetup } from "./renderPage.js";

connectDataViews();

/**
 * Draw a scenario's page as a server sends it: the entry of the test page's
 * server half, built for Node and run in a realm with no DOM.
 *
 * @param setup - The page a scenario asks for.
 * @returns The page's markup, with each element's declarative shadow root.
 */
export default function serverPage(setup: PageSetup): string {
  return collectResultSync(render(renderPage(setup)));
}
