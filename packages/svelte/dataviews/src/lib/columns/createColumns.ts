import type {
  Collection,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { declareColumns } from "@canonical/dataviews-core/bindings";
import type { Component } from "svelte";
import ColumnContent from "./ColumnContent.svelte";
import type {
  AnyColumn,
  ColumnContent as Content,
  DeclaredColumns,
  NoExtra,
  ValuesOf,
} from "./types.js";

/**
 * Declare the columns over a collection, once, at module scope. There is one
 * list: the core checks it and freezes it with `Content` on it, so what a
 * column draws is given in the markup, by the list's own `Content`.
 *
 * @param config - The collection the columns show, and the columns in their
 * declared order.
 * @returns The list a table takes as `columns`: the list itself, never a
 * copy, which carries neither its collection nor `Content`.
 * @throws When two columns share an id, an extra column's id names a field,
 * or two columns head the rows.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default function createColumns<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  const TColumns extends readonly AnyColumn<TFields>[],
>(config: {
  readonly collection: Collection<TFields, TRow>;
  readonly columns: TColumns & NoExtra<TColumns>;
}): DeclaredColumns<TRow, ValuesOf<TFields, TRow, TColumns[number]>> {
  // The list's own part: the same component for every list, told which list
  // it belongs to. Its props are handed on as getters, so they stay live.
  const Content: Component<Content> = (internals, props) =>
    ColumnContent(internals, {
      get list() {
        return list;
      },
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
  const list: readonly object[] = declareColumns(
    config.collection,
    config.columns as readonly AnyColumn<TFields>[],
    { Content },
  );
  // The brand and the cells' types are the declaration's alone.
  return list as unknown as DeclaredColumns<
    TRow,
    ValuesOf<TFields, TRow, TColumns[number]>
  >;
}
