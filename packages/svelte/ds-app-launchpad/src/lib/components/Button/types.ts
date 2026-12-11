import type { ModifierFamily } from "@canonical/ds-types";
import type { Snippet } from "svelte";
import type { ButtonPrimitiveProps } from "../common/ButtonPrimitive/index.js";

export type ButtonProps = ButtonPrimitiveProps & {
  iconLeft?: Snippet;
  iconRight?: Snippet;
  loading?: boolean;
  importance?: ModifierFamily<"importance">;
  anticipation?: ModifierFamily<"anticipation">;
  emphasis?: Extract<ModifierFamily<"emphasis">, "branded">;
  /** The global Density family, and `compact`, which only Launchpad has. */
  density?: ModifierFamily<"density"> | "compact";
};
