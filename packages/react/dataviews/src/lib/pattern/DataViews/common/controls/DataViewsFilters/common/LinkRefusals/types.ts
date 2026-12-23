import type { QueryIssue } from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";

type OwnProps = {
  /** Every refused parameter, as the provider reports it. */
  readonly issues: readonly QueryIssue[];
  /** A field's visible name, from Filters' labels or the field itself. */
  readonly nameField: (field: string) => string;
  /** The navigation's parameters, which each Clear removes one of. */
  readonly params: URLSearchParams;
  /**
   * The adapter's href of a set of parameters, or null when it spells none:
   * only with one does each Clear render as a link before scripts run.
   */
  readonly spellHref: ((params: URLSearchParams) => string) | null;
  /** Remove one refused clause: the parameter it was refused under. */
  readonly onClear: (issue: QueryIssue) => void;
  /** Move focus to the filters' group, where it goes once the list empties. */
  readonly focusGroup: () => void;
};

/**
 * Props of the list of a followed link's refused clauses: its own, and the
 * native props of the `div` it renders as its root.
 */
export type LinkRefusalsProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
