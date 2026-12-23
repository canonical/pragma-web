import {
  areListsEqual,
  resolveTableGeometry,
} from "@canonical/dataviews-core/bindings";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  useDataViewsValue,
  useStableValue,
} from "../../../../../../hooks/index.js";
import type { UseTableGeometryProps, UseTableGeometryResult } from "./types.js";

/** Whether two solved widths are the same, column by column. */
const areWidthsEqual = (a: readonly number[], b: readonly number[]): boolean =>
  areListsEqual(a, b, Object.is);

/**
 * Call `onResize` with each resize of one element. Returns the disconnect,
 * or nothing where there is no observer.
 *
 * @note Impure: observes the element until the returned disconnect is called.
 */
const observeResize = (
  element: HTMLElement,
  onResize: (entry: ResizeObserverEntry) => void,
): (() => void) | undefined => {
  if (typeof ResizeObserver === "undefined") {
    return undefined;
  }
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      onResize(entry);
    }
  });
  observer.observe(element);
  return () => {
    observer.disconnect();
  };
};

/**
 * Measure one mounted table, and share the space it has among its columns as
 * the core divides it.
 *
 * Widths are published once, as the container's track list, rather than
 * written onto every cell. Before the container is measured the tracks are
 * declarative, so server output is deterministic; afterwards they are the
 * solved widths, a live resize's preview among them.
 *
 * The columns share the container's content width less the reserving cells',
 * whose tracks are the stylesheet's: each is read back from the cell it
 * sizes, observed for as long as that cell is there.
 *
 * Two tables with one id share the arrangement while resolving their own
 * widths against their own container.
 */
export default function useTableGeometry(
  ...[layout, interaction, columnIds]: UseTableGeometryProps
): UseTableGeometryResult {
  const [container, setContainer] = useState<number | null>(null);
  const [reserved, setReserved] = useState(0);

  const attach = useCallback(
    (node: HTMLTableElement): (() => void) | undefined => {
      // Inside the border, which is no room for a column. The observer's
      // first report, which follows at once, is the exact content width.
      setContainer(node.clientWidth);
      return observeResize(node, (entry) => {
        setContainer(entry.contentRect.width);
      });
    },
    [],
  );

  // Each reserving cell's last measured width: the selection column's and
  // the settings cell's are the stylesheet's tracks, and the columns share
  // what both leave.
  const reservations = useRef(new Map<HTMLTableCellElement, number>());
  const publishReserved = useCallback((): void => {
    let total = 0;
    for (const width of reservations.current.values()) {
      total += width;
    }
    setReserved(total);
  }, []);
  // Observed on its own: the track is sized in rem, so a root font-size
  // change moves it with no change to the container. Read as its layout
  // width every time — never its bounding box, which an ancestor's
  // transform would scale.
  const reserve = useCallback(
    (cell: HTMLTableCellElement): (() => void) => {
      const measure = (): void => {
        reservations.current.set(cell, cell.offsetWidth);
        publishReserved();
      };
      measure();
      const disconnect = observeResize(cell, measure);
      return () => {
        disconnect?.();
        reservations.current.delete(cell);
        publishReserved();
      };
    },
    [publishReserved],
  );

  const layoutState = useDataViewsValue(layout);
  const interactionState = useDataViewsValue(interaction.state);
  const { widths, template } = useMemo(
    () =>
      resolveTableGeometry({
        columns: columnIds,
        layout: layoutState,
        interaction: interactionState,
        available: container,
        reserved,
      }),
    [columnIds, layoutState, interactionState, container, reserved],
  );
  return {
    attach,
    reserve,
    // No columns, no tracks: nothing is published, and a selectable table's
    // template keeps its selection track alone rather than turning invalid.
    template: template ?? undefined,
    // A preview moves the template alone: the widths stay the layout's, at
    // one reference, until the resize commits.
    widths: useStableValue(widths, areWidthsEqual),
  };
}
