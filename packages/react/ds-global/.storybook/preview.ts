import previewConfig from "@canonical/storybook-config/preview";

import "./styles.css";

const preview = {
  ...previewConfig,
  // Grid is handled entirely by @canonical/storybook-addon-utils: a story sets
  // `parameters.grid` to a GridMode ("intrinsic" | "responsive" | "none") and
  // the addon toggles the matching `.grid` classes on the story root (and the
  // toolbar can override it). No local grid decorator.
  decorators: [...[previewConfig.decorators ?? []].flat()],
  // Storybook reads `tags` from this file's source text and does not reliably
  // merge `tags` spread from an imported preview, so it is declared inline.
  // The sidebar order is `storySorts`, which `createConfig` sets in `main.ts`;
  // Storybook 11 no longer reads `parameters.options.storySort` here.
  // https://github.com/storybookjs/storybook/issues/31842
  tags: ["autodocs"],
};

export default preview;
