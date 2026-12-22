/**
 * Loads the hydration support, then the page. A static import above the page's
 * is not enough: the bundler moved Lit into a chunk that ran before it, and
 * every element was drawn a second time beside the server's markup.
 */
import "@lit-labs/ssr-client/lit-element-hydrate-support.js";

void import("./earlyPage.js");
