// Scaffolded by @canonical/summon-package v0.51.0

import previewConfig from "@canonical/storybook-config/preview";

import type { Preview } from "@storybook/web-components-vite";
import canonical from "./styles.css?inline";
import "../src/styles/desk.css";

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

// Only the preview loads the design system. The shipped desk is self-contained.
const hosts: Record<string, string> = {
  canonical,
  standalone: "",
  custom:
    ":root{--color-text:light-dark(#332617,#fff3de);--color-background:light-dark(#fff8e9,#251d17);--color-text-link:light-dark(#924625,#ffb886);--color-border-muted:light-dark(#d8b789,#755f48);--color-text-muted:light-dark(#705836,#d8c09c);--color-background-container:light-dark(#f5e6ca,#382c20);--typography-font-family-default:Georgia,serif;--grid-gutter:20px}",
};
const preview: Preview = {
  ...previewConfig,
  globalTypes: {
    host: {
      description: "Desk host stylesheet",
      toolbar: {
        icon: "browser",
        dynamicTitle: true,
        items: [
          { value: "canonical", title: "Pragma" },
          { value: "standalone", title: "Standalone" },
          { value: "custom", title: "Custom host" },
        ],
      },
    },
  },
  initialGlobals: { host: "canonical" },
  decorators: [
    (story, context) => {
      let style = document.getElementById("desk-host");
      if (!style) {
        style = document.createElement("style");
        style.id = "desk-host";
        document.head.append(style);
      }
      const mode = context.globals.scheme;
      const scheme = mode === "dark" || mode === "light" ? mode : "light dark";
      const css =
        (hosts[context.globals.host] ?? canonical) +
        `:root{color-scheme:${scheme}} :root.light {color-scheme:light} :root.dark {color-scheme:dark} body {font-family:var(--typography-font-family-default,system-ui,sans-serif);color:var(--color-text,CanvasText);background:var(--color-background,Canvas)}`;
      if (style.textContent !== css) style.textContent = css;
      return story();
    },
  ],
  // Storybook statically parses `preview.ts` for `storySort` and requires the
  // order to be an inline literal — an imported const is rejected — and it
  // does not reliably merge `tags`/`parameters` spread from an imported
  // preview. So both are declared inline here rather than inherited from
  // `@canonical/storybook-config`.
  // https://github.com/storybookjs/storybook/issues/31842
  tags: ["autodocs"],
  parameters: {
    ...previewConfig.parameters,
    layout: "fullscreen",
    options: {
      storySort: {
        order: [
          "Documentation",
          "subcomponents",
          "components",
          "groups",
          "patterns",
          "common",
          "utils",
          "_work_in_progress",
        ],
      },
    },
  },
};

export default preview;
