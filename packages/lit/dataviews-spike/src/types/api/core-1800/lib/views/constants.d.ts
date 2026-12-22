/**
 * The views domain's constants: the state a session starts from and the
 * outcome of a command with no view open.
 */
import type { ViewOutcome, ViewsState } from "./types.js";
/** The state a session starts from, before anything observes it. */
export declare const INITIAL_VIEWS_STATE: ViewsState;
/** The outcome of a command that needs an open view when none is. */
export declare const NO_VIEW_OPEN: ViewOutcome;
