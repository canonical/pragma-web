import type { Preview as ReactPreview } from "@storybook/react-vite";
import type { Preview as SveltePreview } from "@storybook/svelte-vite";
import type { Preview as LitPreview } from "@storybook/web-components-vite";
import { DocsContainer } from "./DocsContainer.js";

/**
 * Preview type for React, Svelte, and Lit Storybooks.
 * Most of the properties are the same, this is a convenience type to avoid
 * having to write the same type for all frameworks.
 */
type Preview = ReactPreview & SveltePreview & LitPreview;

/**
 * Shared preview configuration for Pragma design system Storybooks.
 * Provides autodocs and the themed documentation container.
 *
 * The sidebar order is not set here: Storybook 11 no longer reads
 * `parameters.options.storySort` from the preview, so `createConfig` sets the
 * shared order as `storySorts` in `main` (see `defaultStorySorts`). The docs
 * Code panel is on by default from Storybook 11, so it is not set either.
 *
 * NOTE: Storybook statically parses each package's own `preview.ts` for `tags`
 * and does not reliably merge `tags` spread from an imported preview
 * (https://github.com/storybookjs/storybook/issues/31842), so consuming
 * packages still declare `tags: ["autodocs"]` inline in their local
 * `preview.ts`.
 *
 * Color scheme toggling is handled by @canonical/storybook-addon-utils
 * which provides .light/.dark class toggling via its toolbar control.
 *
 * The explicit `Partial<Preview>` annotation is load-bearing: it stops the
 * emitted declaration inferring `docs.container`'s React prop types, which
 * would make `@types/react` — a devDependency here — required to typecheck the
 * published `./preview` entry in Svelte and Lit consumers. Do not drop it.
 */
export const previewConfig: Partial<Preview> = {
  tags: ["autodocs"],
  parameters: {
    docs: {
      // Themes the documentation page chrome and keeps it on the chosen colour
      // scheme, or the OS light/dark preference when none is chosen. Without
      // this, docs pages fall back to Storybook's stock light theme — see
      // DocsContainer.tsx.
      container: DocsContainer,
    },
  },
};

export default previewConfig;
