import previewConfig from "@canonical/storybook-config/preview";
import type { Preview } from "@storybook/web-components-vite";
import settleElements from "../src/storybook/settleElements.js";

// The page's own sheets: the tokens every element inherits, since a token
// declared on `:root` matches nothing inside a shadow root.
import "./styles.css";

const preview: Preview = {
  ...previewConfig,
  parameters: {
    ...previewConfig.parameters,
    // Every story is checked by the accessibility addon, and a violation
    // fails its test rather than only showing in the panel. The addon looks
    // inside no frame: a server's page that a story draws in one is checked
    // by the `frames` project of `testing/playwright.config.ts`.
    a11y: { test: "error" },
  },
  // A control can name what an element refuses to draw, such as a chart's type
  // its field cannot take: the reason then shows in place of the story, until
  // a value it can draw is chosen.
  afterEach: ({ canvasElement }) => settleElements(canvasElement),
  // Storybook reads `tags` from this file's own text, not from what it spreads.
  tags: ["autodocs"],
};

export default preview;
