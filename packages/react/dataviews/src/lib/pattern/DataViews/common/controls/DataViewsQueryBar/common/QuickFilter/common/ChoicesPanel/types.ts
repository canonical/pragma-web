import type { ComponentProps } from "react";
import type { PanelFilter, QuickFilterPanelProps } from "../../types.js";

type OwnProps = QuickFilterPanelProps<
  Extract<PanelFilter, { readonly kind: "choices" }>
>;

/**
 * The props of a choice's panel, a checkbox list of its options: its own,
 * and the native props of its root fieldset.
 */
export type ChoicesPanelProps = OwnProps &
  Omit<ComponentProps<"fieldset">, keyof OwnProps | "children">;
