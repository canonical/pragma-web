import { type ReactElement, useRef } from "react";
import { useQuickFilters } from "../src/lib/pattern/DataViews/common/controls/DataViewsQueryBar/hooks/index.js";
import { useDataViewsRoot } from "../src/lib/pattern/DataViews/hooks/index.js";
import type { QuickFilterHostProps } from "./types.js";

/**
 * The quick filters of a bar without the bar, inside a root: the machine
 * over the fields given, handed to what draws each filter.
 *
 * @note Impure: observes the machine while mounted, and moves focus.
 */
export default function QuickFilterHost({
  fields,
  announce,
  children,
}: QuickFilterHostProps): ReactElement {
  const part = useRef<HTMLDivElement>(null);
  const root = useDataViewsRoot("QuickFilterHost");
  const { machine, filters, attach } = useQuickFilters(
    part,
    { ...root, announce: announce ?? root.announce },
    fields,
  );
  return (
    <div ref={attach}>{filters.map((filter) => children(filter, machine))}</div>
  );
}
