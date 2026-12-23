import {
  createQuickFilters,
  type QuickFilter,
  type QuickFiltersConfig,
} from "@canonical/dataviews-core/bindings";
import {
  useDataViewsValue,
  useFocusRequest,
  useMachine,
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
 * the place of one that goes.
 *
 * @returns The machine, whose commands the controls run, and its filters.
 * @note Impure: observes the machine while mounted, and moves focus.
 */
export default function useQuickFilters(
  ...[part, scope, fields]: UseQuickFiltersProps
): UseQuickFiltersResult {
  const config = useStableValue<QuickFiltersConfig>({ fields }, isSameConfig);
  const machine = useMachine(createQuickFilters, scope, config);
  useFocusRequest(part, machine);
  const filters = useDataViewsValue(machine.state, { select: readFilters });
  return { machine, filters };
}
