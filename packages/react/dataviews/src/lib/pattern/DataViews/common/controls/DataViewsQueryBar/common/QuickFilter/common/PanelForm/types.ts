import type { PlacedConjunct } from "@canonical/dataviews-core/bindings";
import type { ComponentProps, ReactNode } from "react";

type OwnProps = {
  /**
   * The conjuncts at the addresses the panel's controls stand for, each
   * with its place: the first at an address the form submits through its
   * control, and a further one rides hidden at its own place. Every other
   * clause rides in the form's hidden fields.
   */
  readonly claimed: readonly PlacedConjunct[];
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
