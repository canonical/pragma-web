import {
  createQueryBar,
  type QueryBarConfig,
  type QueryBarState,
} from "@canonical/dataviews-core/bindings";
import { useMemo } from "react";
import {
  useDataViewsValue,
  useFocusRequest,
  useMachine,
} from "../../../../../../hooks/index.js";
import type {
  QueryBarView,
  UseQueryBarProps,
  UseQueryBarResult,
} from "./types.js";

/** A bar whose fields offer no presets. */
const NO_PRESETS: NonNullable<QueryBarConfig["presets"]> = Object.freeze({});

const readView = ({
  clauses,
  focus: _focus,
  ...rest
}: QueryBarState): QueryBarView => ({
  ...rest,
  clauseIds: clauses.map(({ id }) => id),
});

/** Two views showing the same: the machine keeps the identity of what stays. */
const isSameView = (a: QueryBarView, b: QueryBarView): boolean =>
  a.clauseIds.join() === b.clauseIds.join() &&
  (Object.keys(a) as (keyof QueryBarView)[]).every(
    (key) => key === "clauseIds" || Object.is(a[key], b[key]),
  );

/**
 * The query bar's machine and what the bar shows of it, and focus moved where
 * a command asks. Each clause is named by its id alone, for its chip to read,
 * so a clause that changes renders its own chip and not the bar.
 *
 * @returns The machine, whose commands the controls run, and what it shows.
 * @note Impure: observes the machine while mounted, and moves focus.
 */
export default function useQueryBar(
  ...[rootRef, scope, presets = NO_PRESETS]: UseQueryBarProps
): UseQueryBarResult {
  const config = useMemo((): QueryBarConfig => ({ presets }), [presets]);
  const machine = useMachine(createQueryBar, scope, config);
  const view = useDataViewsValue(machine.state, {
    select: readView,
    isEqual: isSameView,
  });
  // Narrow, the summary button is in the bar too, and keeps its focus.
  useFocusRequest(rootRef, machine, { onlyIfLost: view.searchOnly });
  return { machine, view };
}
