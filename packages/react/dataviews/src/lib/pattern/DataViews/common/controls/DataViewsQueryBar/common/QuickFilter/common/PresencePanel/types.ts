import type { ComponentProps } from "react";
import type { PanelFilter, QuickFilterPanelProps } from "../../types.js";

type OwnProps = QuickFilterPanelProps<
  Extract<PanelFilter, { readonly kind: "presence" }>
>;

/**
 * The props of a presence's panel, any, set, or not set: its own, and the
 * native props both its roots take, the radios' fieldset and the note
 * that nothing is offered.
 */
export type PresencePanelProps = OwnProps &
  Omit<
    ComponentProps<"fieldset"> & ComponentProps<"p">,
    keyof OwnProps | "children"
  >;
