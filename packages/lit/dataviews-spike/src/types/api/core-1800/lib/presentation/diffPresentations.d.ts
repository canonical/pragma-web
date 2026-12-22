import type { PreferencePatch, ViewPresentation } from "./types.js";
/**
 * The patch that takes one arrangement to another: every key whose value
 * differs, with its new value, and undefined for a key that is gone.
 */
export default function diffPresentations(before: ViewPresentation, after: ViewPresentation): PreferencePatch;
