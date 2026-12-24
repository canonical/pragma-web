/**
 * Let every element find its root while the server renders, an application's
 * own and plain layouts included. Called once, at start-up; calling it again
 * does nothing.
 *
 * @note Impure: it gives each Lit element the shadow root it has in a browser,
 * and connects none, so no `connectedCallback` runs.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare function connectDataViews(): void;

export default connectDataViews;
