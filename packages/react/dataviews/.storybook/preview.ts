import previewConfig from "@canonical/storybook-config/preview";
import type { Preview } from "@storybook/react-vite";
import { holdDeferredParts } from "../src/testing/index.js";
import loadDeferredParts from "../testing/loadDeferredParts.js";

import "./styles.css";

/** The page the keyboard suite marks to start with every part held. */
type HeldPage = {
  __DATAVIEWS_HOLD__?: boolean;
  __releaseDeferredParts?: () => Promise<void>;
};

/**
 * Every part loaded after hydration draws at once, as from a warm cache,
 * unless the keyboard suite marked the page to start held; it then
 * releases them through `__releaseDeferredParts`.
 */
const loadParts = async (): Promise<void> => {
  const page = globalThis as HeldPage;
  if (page.__DATAVIEWS_HOLD__) {
    page.__releaseDeferredParts = holdDeferredParts().release;
    return;
  }
  await loadDeferredParts();
};

const preview: Preview = {
  ...previewConfig,
  parameters: {
    ...previewConfig.parameters,
    // Every story is checked by the accessibility addon, and a violation
    // fails its test rather than only showing in the panel.
    a11y: { test: "error" },
    // Inline, not imported: Storybook reads the order statically and rejects
    // an imported one (https://github.com/storybookjs/storybook/issues/31842).
    options: {
      storySort: {
        order: [
          "Documentation",
          [
            "Welcome",
            "Getting started",
            "Guides",
            [
              "Composition",
              "Recipes",
              "Without JavaScript",
              "Build your own renderer",
            ],
            "Data sources",
            ["REST API", "GraphQL API"],
            "Messages and internationalization",
          ],
          "subcomponents",
          "components",
          ["QueryInput", "QueryChip", "FilterButton", "FilterOptions"],
          "groups",
          "patterns",
          [
            "DataViews",
            [
              "Controls",
              [
                "QueryBar",
                ["Narrow", "Quick filters"],
                "Filters",
                "Search",
                "SortPanel",
                "SavedViews",
                "Pagination",
                "ActionBar",
              ],
              "Renderers",
              ["DataTable", "DataCards", "DataChart", "DataChartWithTable"],
            ],
          ],
        ],
      },
    },
  },
  // A story of the pre-load state takes `holdDeferredParts` in its loaders.
  loaders: [loadParts],
  // https://github.com/storybookjs/storybook/issues/31842
  tags: ["autodocs"],
};

export default preview;
