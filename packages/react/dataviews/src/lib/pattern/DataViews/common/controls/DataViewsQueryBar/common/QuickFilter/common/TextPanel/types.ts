import type { ComponentProps } from "react";
import type { QuickFilterPanelProps } from "../../types.js";

type OwnProps = QuickFilterPanelProps<"text">;

/**
 * The props of a text's panel, one input per operator offered: its own,
 * and the native props of its root.
 */
export type TextPanelProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
