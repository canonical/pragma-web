import previewConfig from "@canonical/storybook-config/preview";
import type { Preview, StoryContext } from "@storybook/svelte-vite";

import "./styles.css";

const preview: Preview = {
  ...previewConfig,
  parameters: {
    ...previewConfig.parameters,
    // Every story is checked by the accessibility addon, and a violation
    // fails its test rather than only showing in the panel.
    a11y: { test: "error" },
    docs: {
      ...previewConfig.parameters?.docs,
      source: {
        ...previewConfig.parameters?.docs?.source,
        // A story that carries an application's code shows that, and not the
        // story's own.
        transform: (code: string, { parameters }: StoryContext) =>
          parameters.consumerCode ?? code,
      },
    },
  },
  // Storybook reads `tags` from this file's own text, not from what it spreads.
  tags: ["autodocs"],
};

export default preview;
