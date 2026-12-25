import type { Naming, NativeProps, Part } from "../../types.js";

/**
 * Props of the filters; the rest reach the `form` around them.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsFiltersProps = {
  /** The group's legend, which names it; the messages' `filters` by default. */
  label?: string | undefined;
  /**
   * The fields whose controls show by default, in the order given. Every other
   * field the source declares filterable stays reachable in the disclosure the
   * messages' `moreFilters` names, and a field carrying a restriction always
   * shows its control, so an applied restriction is never hidden. Left out or
   * empty, every field shows. It is the application's choice of presentation:
   * the source never declares it and the collection's schema never carries it.
   * Naming a field the collection lacks throws.
   */
  primary?: readonly string[] | undefined;
} & NativeProps<"form", Naming | "method" | "onsubmit">;

/** The component, which reads everything else from the enclosing root. */
export type DataViewsFiltersComponent = Part<DataViewsFiltersProps>;
