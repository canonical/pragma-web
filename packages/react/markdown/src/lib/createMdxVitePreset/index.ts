/**
 * The MDX build entry, `@canonical/markdown-react/mdx/vite`, for a Vite
 * configuration. It loads the MDX compiler, which needs Node, so it is kept
 * apart from `@canonical/markdown-react/mdx`, which runs in the browser.
 *
 * @module
 */
export { default as createMdxVitePreset } from "./createMdxVitePreset.js";
