import type { ViewsState } from "./types.js";
/**
 * Why a name cannot be given to a view, or null. It is checked against
 * every listed view and the open one, so it waits for the listing; the
 * view named by `except` may keep its own name.
 */
export default function describeNameIssue(name: string, state: ViewsState, except: string | null): string | null;
