/* @canonical/generator-ds 0.10.0-experimental.3 */

import type { ModifierFamily } from "@canonical/ds-types";
import type { HTMLSelectAttributes } from "svelte/elements";

export interface SelectProps extends HTMLSelectAttributes {
  ref?: HTMLSelectElement;
  density?: ModifierFamily<"density">;
  severity?: ModifierFamily<"severity">;
  importance?: Extract<ModifierFamily<"importance">, "tertiary">;
}
