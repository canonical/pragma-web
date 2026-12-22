import { createConfig, defaultStorySorts } from "@canonical/storybook-config";

const config = createConfig("react", {
  staticDirs: ["../src/assets", "../public"],
  // Alphabetical WITHIN each group, while the shared `order` still pins the
  // top-level tier order. Without a method, items in a group that aren't listed
  // (every component under `components`) keep their file-discovery order —
  // which floated Tooltip to the top of the sidebar.
  storySorts: defaultStorySorts.map((sort) => ({
    ...sort,
    method: "alphabetical" as const,
  })),
});

export default {
  ...config,
  stories: [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx|svelte)",
  ],
};
