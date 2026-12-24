import previewConfig from "@canonical/storybook-config/preview";
import type { Preview } from "@storybook/svelte-vite";

import "./styles.css";

const preview: Preview = {
  ...previewConfig,
  parameters: {
    ...previewConfig.parameters,
    // Every story is checked by the accessibility addon, and a violation
    // fails its test rather than only showing in the panel.
    a11y: { test: "error" },
  },
  // Storybook reads `tags` from this file's own text, not from what it spreads.
  tags: ["autodocs"],
};

export default preview;
