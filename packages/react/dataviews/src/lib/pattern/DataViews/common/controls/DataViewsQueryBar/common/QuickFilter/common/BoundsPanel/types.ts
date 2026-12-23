import type { ComponentProps } from "react";
import type { PanelFilter, QuickFilterPanelProps } from "../../types.js";

type OwnProps = QuickFilterPanelProps<
  Extract<PanelFilter, { readonly kind: "number" | "date" | "text" }>
>;

/**
 * The props of a number's or a date's panel, a lower and an upper bound:
 * its own, and the native props of its root.
 */
export type BoundsPanelProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
