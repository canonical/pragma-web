import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { connectDataViews } from "../src/lib/server/index.js";
import renderGuidePage from "./renderGuidePage.js";
import renderPage from "./renderPage.js";
import renderPrototypesPage from "./renderPrototypesPage.js";

connectDataViews();

/** Each page the server's half draws, by name: one template over its setup. */
const PAGES = {
  scenario: renderPage,
  prototypes: renderPrototypesPage,
  guide: renderGuidePage,
};

/** What each page is drawn from, by the page's name. */
export type ServerPageSetups = {
  readonly [TName in keyof typeof PAGES]: Parameters<(typeof PAGES)[TName]>[0];
};

/**
 * Draw a page as a server sends it: the entry of the test pages' server
 * half, built for Node and run in a realm with no DOM.
 *
 * @param name - The page.
 * @param setup - What the page is drawn from.
 * @returns The page's markup, with each element's declarative shadow root.
 */
export default function serverPage<TName extends keyof ServerPageSetups>(
  name: TName,
  setup: ServerPageSetups[TName],
): string {
  // The name picks the template that takes its setup: a compiler does not
  // follow that through a key it knows only as one of several.
  const draw = PAGES[name] as (setup: ServerPageSetups[TName]) => unknown;
  return collectResultSync(render(draw(setup)));
}
