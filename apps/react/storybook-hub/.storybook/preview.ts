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
        "Insets/Control block",
        "Insets/Action inline",
        "Insets/Field inline",
        "Insets/Pill inline",
        "Insets/Inline text",
        "Insets/Surface padding",
        "Gaps/Mark to label",
        "Gaps/Container gaps",
        "Layout/Label continuation",
        "Layout/Density by placement",
        "Layout/Repeating rows",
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
