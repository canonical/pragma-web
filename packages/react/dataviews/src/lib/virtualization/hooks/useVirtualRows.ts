import { assertInvariant } from "@canonical/dataviews-core/bindings";
import { createVirtualRows } from "@canonical/dataviews-core/virtualization";
import {
  type FocusEvent,
  useCallback,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { EntryPlacement } from "../types.js";
import type { UseVirtualRowsProps, UseVirtualRowsResult } from "./types.js";

/**
 * The mounted body, which a layout effect and every listener it installs
 * run with. An absent one is a hook driven outside its table.
 */
const readMounted = (
  body: HTMLTableSectionElement | null,
): HTMLTableSectionElement => {
  if (body === null) {
    throw new Error("the virtualized body is not mounted");
  }
  return body;
};

/** The viewport a body measures against: the table root, its parent. */
const readViewport = (body: HTMLTableSectionElement | null): HTMLElement =>
  // A mounted body is rendered inside the table's root, so it has a parent.
  assertInvariant(
    readMounted(body).parentElement,
    "a table root over the body",
  );

/**
 * Mount one table's entries near its viewport: the core's virtual rows, and
 * the browser work feeding them.
 *
 * The table's root is the viewport. One resize observer reports the
 * viewport's size and every mounted row's. The row holding focus stays
 * mounted wherever the viewport goes.
 *
 * On the server, and while hydrating, every entry is mounted: the full
 * current window is the markup a reader without JavaScript gets, and the
 * rows are narrowed once the viewport is measured.
 *
 * @note Impure: observes the viewport's scroll and sizes while mounted, and
 * sets its scroll to hold the rows in view.
 */
export default function useVirtualRows(
  ...[entries, estimatedRowHeight, model, { tracks } = {}]: UseVirtualRowsProps
): UseVirtualRowsResult {
  const rows = useMemo(
    () =>
      createVirtualRows({
        estimatedRowHeight,
        canMeasure: typeof ResizeObserver !== "undefined",
      }),
    [estimatedRowHeight],
  );
  const body = useRef<HTMLTableSectionElement>(null);
  // The entry id of every mounted row element.
  const [elements] = useState(() => new Map<Element, string>());
  const observer = useRef<ResizeObserver | null>(null);
  const [, refresh] = useReducer((count: number) => count + 1, 0);

  // Set while rendering, so the rows always are the entries rendered. Setting
  // the same entries again does nothing, so a render StrictMode repeats or
  // React discards leaves the rows as one commit would.
  rows.setEntries(entries);
  const mounted = useSyncExternalStore(rows.subscribe, rows.get, rows.readAll);

  // The header sticks to the viewport's top and the rows show beneath it:
  // the entries in view start where the scroll does, in a viewport one
  // header shorter.
  const place = useCallback((): void => {
    const group = readMounted(body.current);
    const { scrollTop, clientHeight } = readViewport(group);
    rows.place(scrollTop, clientHeight - group.offsetTop);
  }, [rows]);

  // One ref per mounted entry, held for as long as its row is mounted so a
  // memoised row is never rendered again for a new one.
  const readRowRef = useMemo(() => {
    const refs = new Map<string, EntryPlacement["ref"]>();
    return (id: string): EntryPlacement["ref"] => {
      const known = refs.get(id);
      if (known !== undefined) {
        return known;
      }
      const attach = (node: HTMLTableRowElement): (() => void) => {
        refs.set(id, attach);
        elements.set(node, id);
        const detach = rows.attach(id);
        observer.current?.observe(node);
        // A row can hold focus before it is attached: a control focused
        // while hydrating, or a row that new virtual rows mount again.
        if (node.contains(node.ownerDocument.activeElement)) {
          rows.retain(id);
        }
        return () => {
          observer.current?.unobserve(node);
          elements.delete(node);
          detach();
          refs.delete(id);
        };
      };
      return attach;
    };
  }, [rows, elements]);

  const handleFocus = useCallback(
    (event: FocusEvent<HTMLTableSectionElement>): void => {
      // The body's own row: the ancestor whose parent is the body, never a
      // row of a table inside a cell.
      let row = event.target as Element | null;
      while (row !== null && row.parentElement !== event.currentTarget) {
        row = row.parentElement;
      }
      const id = row === null ? undefined : elements.get(row);
      if (id !== undefined) {
        rows.retain(id);
      }
    },
    [rows, elements],
  );

  // Focus that leaves the body lets its row go. Focus that leaves the
  // window has not left the body, and the row waits for its return.
  const handleBlur = useCallback(
    (event: FocusEvent<HTMLTableSectionElement>): void => {
      const group = event.currentTarget;
      if (
        !group.contains(event.relatedTarget) &&
        group.ownerDocument.hasFocus()
      ) {
        rows.retain(null);
      }
    },
    [rows],
  );

  useLayoutEffect(() => {
    const viewport = readViewport(body.current);
    const resizes =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver((records) => {
            const sizes: [string, number][] = [];
            let rowWidth: number | null = null;
            for (const record of records) {
              const id = elements.get(record.target);
              // A record without a box reports nothing to measure.
              const box = record.borderBoxSize.at(0);
              if (id !== undefined && box !== undefined) {
                sizes.push([id, box.blockSize]);
                rowWidth = box.inlineSize;
              }
            }
            const start = rows.measure(sizes, rowWidth);
            if (start !== null) {
              viewport.scrollTop = start;
            }
            // The viewport's own size may be what was reported.
            place();
          });
    observer.current = resizes;
    resizes?.observe(viewport);
    for (const element of elements.keys()) {
      resizes?.observe(element);
    }
    place();
    viewport.addEventListener("scroll", place);
    return () => {
      viewport.removeEventListener("scroll", place);
      resizes?.disconnect();
      observer.current = null;
    };
  }, [rows, elements, place]);

  useLayoutEffect(() => {
    const start = rows.settle({ drawn: mounted, model, tracks });
    if (start !== null) {
      readViewport(body.current).scrollTop = start;
      place();
    }
    // Rendered now, before the first paint too: the store's own subscription
    // is taken only after it.
    if (rows.get() !== mounted) {
      refresh();
    }
  });

  return {
    mounted,
    body,
    readRowRef,
    onFocus: handleFocus,
    onBlur: handleBlur,
  };
}
