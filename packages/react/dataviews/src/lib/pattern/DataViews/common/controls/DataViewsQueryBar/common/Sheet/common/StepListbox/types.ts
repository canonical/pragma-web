import type { QueryBarSheetState } from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";

/** StepListbox's own props. */
type OwnProps = {
  /** The step, whose label names the listbox: "Choose a field". */
  readonly list: Extract<QueryBarSheetState["walk"], { readonly kind: "list" }>;
  /** Called with the id of an option a reader clicks. */
  readonly onChoose: (optionId: string) => void;
};

/**
 * Props of one step of "Add filter" as a listbox. The rest reach its
 * `div`, apart from `children`, which it renders itself, `role` and the
 * name and selection attributes it sets.
 */
export type StepListboxProps = OwnProps &
  Omit<
    ComponentProps<"div">,
    | keyof OwnProps
    | "children"
    | "role"
    | "aria-label"
    | "aria-labelledby"
    | "aria-multiselectable"
  >;
