import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { createSortControls } from "@canonical/dataviews-core/bindings";
import { useMemo } from "react";
import {
  useDataViewsValue,
  useMachine,
} from "../../../../../../hooks/index.js";
import type { UseHeaderSortProps, UseHeaderSortResult } from "./types.js";

/**
 * The table header row's sort, as the core's ordering machine has it over the
 * columns shown now: what each heading shows of the ordering in force, and
 * the commands every heading shares.
 */
export default function useHeaderSort<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(...[scope, columns]: UseHeaderSortProps<TFields, TRow>): UseHeaderSortResult {
  const config = useMemo(() => ({ columns }), [columns]);
  const controls = useMachine(createSortControls<TFields, TRow>, scope, config);
  const { linked, places, primary, refusal } = useDataViewsValue(
    controls.state,
  );
  return {
    linked,
    places,
    primary,
    refusal,
    change: controls.change,
    spellHref: controls.spellHref,
    clearRefusal: controls.dismissRefusal,
  };
}
