import { createConfig } from "@canonical/storybook-config";
import { type InlineConfig, mergeConfig } from "vite";
import drawServerMarkup from "./drawServerMarkup.js";

// The DataViews controls and renderers in reading order, as React's
// Storybook lists them, rather than alphabetically.
const base = createConfig("lit", {
  storySorts: [
    {
      order: [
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
  ],
});

export default {
  ...base,
  // A story of a page without scripts shows what a server sends for it.
  viteFinal: (vite: InlineConfig): InlineConfig =>
    mergeConfig(vite, { plugins: [drawServerMarkup()] }),
};
