import type { Component } from "svelte";
import type { CreateColumns, DeclaredColumns } from "../types/api/columns.js";
import ColumnContent, { type ContentProps } from "./ColumnContent.svelte";
import { columnRegistry } from "./columnRegistry.js";

/** Declare the columns over a collection, with the component that fills them. */
const createColumns: CreateColumns = ({ collection, columns: given }) => {
  const list = given.map((column) =>
    Object.freeze({ ...column, id: column.id ?? column.field }),
  );
  // One component per list, so its content knows the list it was written for.
  const Content: Component<Omit<ContentProps, "list">> = (internals, props) =>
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
  columnRegistry.set(list, collection);
  // biome-ignore lint/suspicious/noExplicitAny: the brand is type-only
  return Object.freeze(list) as unknown as DeclaredColumns<any, any>;
};

export default createColumns;
