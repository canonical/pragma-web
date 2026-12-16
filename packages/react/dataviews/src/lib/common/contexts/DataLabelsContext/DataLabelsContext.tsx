import type { PredicateOperand } from "@canonical/dataviews-core";
import type { ResolvedLabels } from "@canonical/dataviews-core/bindings";
import { createContext } from "react";

/** The names nothing installed: each field by its name, each option as text. */
const NO_NAMES: ResolvedLabels = Object.freeze({
  noun: undefined,
  readFieldLabel: (field: string): string => field,
  readOptionLabel: (_field: string, value: PredicateOperand): string =>
    String(value),
});

/**
 * React context carrying the names a renderer gives its collection's data,
 * resolved once by the part that owns them, so a cell, a heading or a
 * checkbox reads the same names without every renderer between passing
 * them on. Names fields and options as themselves where nothing installed
 * it: a private part rendered alone in a test.
 */
const DataLabelsContext = createContext<ResolvedLabels>(NO_NAMES);

export default DataLabelsContext;
