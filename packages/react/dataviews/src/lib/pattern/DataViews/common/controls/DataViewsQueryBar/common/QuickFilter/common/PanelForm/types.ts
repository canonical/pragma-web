import type { QuickFilter } from "@canonical/dataviews-core/bindings";
import type { ComponentProps, ReactNode } from "react";

type OwnProps = {
  /**
   * What the form carries beside the panel's own controls until scripts
   * run: every other parameter, and each further clause at a control's
   * address, at its own place.
   */
  readonly hidden: Extract<
    QuickFilter,
    { readonly arrangement: "button" }
  >["hidden"];
  /** Whether the navigation adapter spells hrefs, which the form needs. */
  readonly hasHref: boolean;
  /** The panel's controls. */
  readonly children: ReactNode;
};

/**
 * The props of a quick filter's panel form: its own, and the native props
 * of its root form, drawn where the navigation adapter spells hrefs.
 */
export type PanelFormProps = OwnProps &
  Omit<ComponentProps<"form">, keyof OwnProps | "method" | "onSubmit">;
