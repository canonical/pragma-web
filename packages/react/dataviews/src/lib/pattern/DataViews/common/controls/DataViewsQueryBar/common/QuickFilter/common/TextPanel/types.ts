import type { ComponentProps } from "react";
import type { PanelFilter, QuickFilterPanelProps } from "../../types.js";

type OwnProps = QuickFilterPanelProps<
  Extract<PanelFilter, { readonly kind: "number" | "date" | "text" }>
>;

/**
 * The props of a text's panel, one input per operator offered: its own,
 * and the native props of its root.
 */
export type TextPanelProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
