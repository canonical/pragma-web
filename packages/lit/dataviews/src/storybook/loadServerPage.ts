import type { Loader } from "@storybook/web-components-vite";
import drawInWorker from "./drawInWorker.js";

/** One page of a server's, as a story shows it. */
export type ServerPage = {
  /** What the server sends for the page the story opens on. */
  readonly markup: string;
  /** Draws the page at the query a link or a form leads to. */
  readonly follow: (query: string) => Promise<string>;
};

/** The module that draws a page, asked for only once a page is to be drawn. */
type LoadWorker = () => Promise<{ readonly default: string }>;

/**
 * Load a server's page before its story draws, as `loaded.page`. It is the
 * one drawn as Storybook was built, and costs nothing, unless the preview's
 * own `query` parameter names another address or a control was changed: the
 * page is then drawn in the browser. Story-only.
 *
 * @param pages - The pages drawn as Storybook was built, by name.
 * @param name - The story's page.
 * @param loadWorker - Imports the same module with `?draw`.
 * @returns The story's loader.
 */
export default function loadServerPage(
  pages: Readonly<Record<string, string>>,
  name: string,
  loadWorker: LoadWorker,
): Loader {
  return async ({ args, initialArgs }) => {
    const draw = async (asked: Readonly<Record<string, unknown>>) =>
      drawInWorker((await loadWorker()).default, name, { ...args, ...asked });
    const query = new URLSearchParams(window.location.search).get("query");
    const isAsBuilt =
      query === null && JSON.stringify(args) === JSON.stringify(initialArgs);
    const markup = isAsBuilt
      ? pages[name]
      : await draw(query === null ? {} : { query });
    if (markup === undefined) {
      throw new Error(`the server draws no page named "${name}"`);
    }
    return { page: { markup, follow: (query) => draw({ query }) } } satisfies {
      page: ServerPage;
    };
  };
}
