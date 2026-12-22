import previewConfig from "@canonical/storybook-config/preview";
import "@canonical/motion-control/style.css";
import "@canonical/react-motion-control/style.css";
// The application the stories play their scenes over.
import "../src/testing/demo.css";

// The root declaration: one context (`app` | `site` | `docs`) and one density
// (`comfortable` | `dense`), which together choose the spacing and
// control-height channel every control reads. It goes on the document element,
// because a docs page renders several stories into one document, and at module
// scope, so the first paint already has it.
//
// Nothing else belongs here. `@canonical/storybook-addon-utils`, which
// `createConfig` registers, owns the light/dark toggle on this same element
// from its toolbar; writing a scheme here would make this file a second owner
// of it.
if (typeof document !== "undefined") {
  document.documentElement.classList.add("app", "comfortable");
}

const preview = {
  ...previewConfig,
  // Storybook reads `tags` from this file's source text and does not reliably
  // merge `tags` spread from an imported preview, so it is declared inline.
  // The sidebar order is `storySorts`, which `createConfig` sets in `main.ts`;
  // Storybook 11 no longer reads `parameters.options.storySort` here.
  // https://github.com/storybookjs/storybook/issues/31842
  tags: ["autodocs"],
};

export default preview;
