import type {
  Collection,
  FilterHandle,
  PredicateOperand,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  narrowProvider,
  resolveDisplayStatus,
} from "@canonical/dataviews-core/bindings";
import { readChannel } from "../reactivity/index.js";
import type { DataViewsRoot, DataViewsScope } from "./types.js";

/** The handles of a root's filter records, whatever their fields. */
type Handles = Readonly<
  Record<string, Readonly<Record<string, FilterHandle<unknown>>>>
>;

/**
 * One filter over its record: read and edited in place, holding nothing of
 * its own. Every kind gets every member; the types offer each kind its own.
 */
const createFilter = (handle: FilterHandle<unknown>) => ({
  get applied() {
    return readChannel(handle.applied);
  },
  get feedback() {
    return readChannel(handle.state).feedback;
  },
  get others() {
    return readChannel(handle.others);
  },
  get nth() {
    return readChannel(handle.nth);
  },
  set: handle.set,
  clear: handle.clear,
  get input() {
    return readChannel(handle.state).input;
  },
  set input(value: string | number | null | undefined) {
    handle.edit(String(value ?? ""));
  },
  get choices() {
    const applied = readChannel(handle.applied);
    return applied.kind === "value" && applied.value instanceof Set
      ? [...applied.value]
      : [];
  },
  set choices(options: readonly PredicateOperand[]) {
    if (options.length === 0) handle.clear();
    else handle.set(options);
  },
});

/** One filter for each field and operator of a root's records. */
const createFilters = (handles: Handles) =>
  Object.fromEntries(
    Object.entries(handles).map(([field, operators]) => [
      field,
      Object.fromEntries(
        Object.entries(operators).map(([operator, handle]) => [
          operator,
          createFilter(handle),
        ]),
      ),
    ]),
  );

/**
 * Make the scope an application reads a root through: getters over the
 * root's provider and its channels, so a replaced provider is followed and
 * nothing is copied.
 *
 * @param root - The enclosing root's value.
 * @param collection - The collection the root's provider was built over.
 * @returns The scope, in the collection's types.
 */
export default function createScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  root: DataViewsRoot,
  collection: Collection<TFields, TRow>,
): DataViewsScope<TFields, TRow> {
  const readProvider = () =>
    narrowProvider(root.provider, collection, "getDataViews");
  // One set of filters for each set of records: a replaced provider brings
  // other records, and so other filters.
  const filters = new WeakMap<object, ReturnType<typeof createFilters>>();
  const scope = {
    get collection() {
      return readProvider().collection;
    },
    get capabilities() {
      return readProvider().capabilities;
    },
    get store() {
      return readProvider().store;
    },
    get views() {
      return readProvider().views;
    },
    get refresh() {
      return readProvider().refresh;
    },
    get runAction() {
      return readProvider().runAction;
    },
    get query() {
      return readChannel(readProvider().store.query.state);
    },
    get rows() {
      return readChannel(readProvider().store.result.state).rows;
    },
    get status() {
      const { query, result } = readProvider().store;
      return resolveDisplayStatus(
        readChannel(query.state),
        readChannel(result.state),
      );
    },
    get pending() {
      return (
        readChannel(readProvider().store.result.state).pendingRequestId !== null
      );
    },
    get selection() {
      return readChannel(readProvider().store.selection.state);
    },
    get filters() {
      const handles: Handles = root.inputs.handles;
      const made = filters.get(handles) ?? createFilters(handles);
      filters.set(handles, made);
      return made;
    },
  };
  // The filters' members differ by the kind of each field, which only the
  // collection's types know.
  return scope as unknown as DataViewsScope<TFields, TRow>;
}
