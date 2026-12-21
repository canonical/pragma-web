import previewConfig from "@canonical/storybook-config/preview";
import type { Preview } from "@storybook/react-vite";

import "./styles.css";

const parameters: Preview["parameters"] & {
  options: {
    storySort: (a: { title: string }, b: { title: string }) => number;
  };
} = {
  ...previewConfig.parameters,
  options: {
    storySort: (a, b) => {
      const prefix = "Spacing buckets/";
      if (!a.title.startsWith(prefix) || !b.title.startsWith(prefix)) {
        return 0;
      }

      const order = [
        "Insets/01 Control block",
        "Insets/02 Action inline",
        "Insets/03 Field inline",
        "Gaps/04 Mark to label",
        "Gaps/05 Container gaps",
        "Insets/06 Surface padding",
        "Layout/07 Composite spacing",
        "Layout/08 Density by placement",
        "Layout/09 Repeating rows",
        "Insets/26 Inline text",
        "Insets/Pill inline",
      ];
      const indexA = order.indexOf(a.title.slice(prefix.length));
      const indexB = order.indexOf(b.title.slice(prefix.length));
      const rankA = indexA < 0 ? order.length : indexA;
      const rankB = indexB < 0 ? order.length : indexB;
      return rankA - rankB;
    },
  },
};

const preview: Preview = {
  ...previewConfig,
  // Storybook reads `tags` from this file's source text to build the story
  // index, so the `autodocs` tag spread from the imported preview is not seen
  // and no component docs pages are generated. Declare it inline.
  // https://github.com/storybookjs/storybook/issues/31842
  tags: ["autodocs"],
  parameters,
};

export default preview;
