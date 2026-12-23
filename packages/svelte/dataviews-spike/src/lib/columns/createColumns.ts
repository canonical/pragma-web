import { declareColumns } from "@canonical/dataviews-core/bindings";
import type { Component } from "svelte";
import type { CreateColumns } from "../../types/api/columns.js";
import ColumnContent from "./ColumnContent.svelte";
import type { ColumnContentProps } from "./types.js";

/**
 * The core's own list behind each one here. The core knows a list's collection
 * by the list, and freezes it, so it cannot carry the component itself.
 */
const declaredLists = new WeakMap<object, readonly object[]>();

/** The list the core knows, for its checks. */
export const readDeclared = (columns: readonly object[]): readonly object[] =>
  declaredLists.get(columns) ?? columns;

/** Declare the columns over a collection, with the component that fills them. */
const createColumns: CreateColumns = ({ collection, columns }) => {
  const declared = declareColumns(collection, columns);
  const list = [...declared];
  declaredLists.set(list, declared);
  const Content: Component<Omit<ColumnContentProps, "list">> = (
    internals,
    props,
  ) =>
    ColumnContent(internals, {
      list,
      get column() {
        return props.column;
      },
      get cell() {
        return props.cell;
      },
      get header() {
        return props.header;
      },
    });
  // Not listed with the columns: a list still copies and compares as data.
  Object.defineProperty(list, "Content", { value: Content });
  return Object.freeze(list) as never;
};

export default createColumns;
