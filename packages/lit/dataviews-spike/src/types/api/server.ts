/** `@canonical/dataviews-lit/server`. Needs the optional peer `@lit-labs/ssr`. */

/**
 * Lets every element find its root while the server renders, an
 * application's own and plain layouts included. It gives each Lit element the
 * shadow root it has in a browser, and connects none, so no
 * `connectedCallback` runs. Call it once, at start-up. Calling it again does
 * nothing.
 */
export declare function connectDataViews(): void;
