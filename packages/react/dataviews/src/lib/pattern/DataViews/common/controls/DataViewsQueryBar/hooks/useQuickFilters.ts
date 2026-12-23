import {
  createQuickFilters,
  type QuickFilter,
  type QuickFiltersConfig,
} from "@canonical/dataviews-core/bindings";
import {
  useDataViewsValue,
  useFocusReport,
  useFocusRequest,
  useMachine,
  useMergedRef,
  useStableValue,
} from "../../../../../../hooks/index.js";
import type { UseQuickFiltersProps, UseQuickFiltersResult } from "./types.js";

/** Two configs asking for the same filters, arranged the same. */
const isSameConfig = (a: QuickFiltersConfig, b: QuickFiltersConfig): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const readFilters = (state: {
  readonly filters: readonly QuickFilter[];
}): readonly QuickFilter[] => state.filters;

/**
 * The quick filters of one bar: the core's machine over the fields asked
 * for, each filter as it shows, and focus moved to the control that takes
 * the place of one that goes. What is typed applies as its control is left.
 *
 * @returns The machine, whose commands the controls run, its filters, and what
 * attaches to the element around them.
 * @note Impure: observes the machine while mounted, and moves focus.
 */
export default function useQuickFilters(
  ...[part, scope, fields]: UseQuickFiltersProps
): UseQuickFiltersResult {
  const config = useStableValue<QuickFiltersConfig>({ fields }, isSameConfig);
  const machine = useMachine(createQuickFilters, scope, config);
  useFocusRequest(part, machine);
  const watch = useFocusReport(machine, { atOnce: true });
  const attach = useMergedRef(watch, { ref: part });
  const filters = useDataViewsValue(machine.state, { select: readFilters });
  return { machine, filters, attach };
}
