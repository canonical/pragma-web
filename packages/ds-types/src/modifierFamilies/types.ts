import type { MODIFIER_FAMILIES } from "./constants.js";

/**
 * A helper type that extracts the union type of a modifier family
 * e.g. `ModifierFamily<"severity">` resolves to `"information" | "warning" | "error"`
 */
export type ModifierFamily<T extends keyof typeof MODIFIER_FAMILIES> =
  (typeof MODIFIER_FAMILIES)[T][number];
