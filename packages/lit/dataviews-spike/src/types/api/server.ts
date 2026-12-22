/** `@canonical/dataviews-lit/server`. Needs the optional peer `@lit-labs/ssr`. */

/**
 * Makes the server connect every element that shares or reads a root, the
 * application's own included, so that context reaches them. Call it once,
 * at start-up. Calling it again does nothing.
 */
export declare function connectDataViews(): void;
