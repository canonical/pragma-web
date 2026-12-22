import type { ResetConfig } from "../store/index.js";
import type { ResetPlan } from "./types.js";
/**
 * Read what a reset's config removes: whether it is bare, whether it lands
 * the query, and the preference paths it clears, each with its scope. A
 * path another path covers, or repeats, collapses into it, so order and
 * repetition mean nothing.
 */
export default function planReset(config: ResetConfig | undefined): ResetPlan;
