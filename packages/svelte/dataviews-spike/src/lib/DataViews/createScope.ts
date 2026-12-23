import type { FilterHandle, PredicateOperand } from "@canonical/dataviews-core";
import { resolveDisplayStatus } from "@canonical/dataviews-core/bindings";
import type { DataViewsScope } from "../../types/api/scope.js";
import readChannel from "../reactivity/readChannel.js";
import type { DataViewsRoot } from "./context.js";

/** One filter, read and edited in place. It holds nothing of its own. */
const createFilter = (handle: FilterHandle<unknown>) => ({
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
  set choices(options: PredicateOperand[]) {
    if (options.length === 0) handle.clear();
    else handle.set(options);
  },
  get applied() {
    return readChannel(handle.applied);
  },
  get feedback() {
    return readChannel(handle.state).feedback;
  },
  set: handle.set,
  clear: handle.clear,
});

const createFilters = (
  handles: Readonly<
    Record<string, Readonly<Record<string, FilterHandle<unknown>>>>
  >,
) =>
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

/** The scope a root shows an application: getters over its channels. */
export default function createScope(
  root: DataViewsRoot,
): DataViewsScope<never> {
  const cache = new WeakMap<object, ReturnType<typeof createFilters>>();
  const scope = {
    get collection() {
      return root.provider.collection;
    },
    get capabilities() {
      return root.provider.capabilities;
    },
    get store() {
      return root.provider.store;
    },
    get views() {
      return root.provider.views;
    },
    get runAction() {
      return root.provider.runAction;
    },
    refresh: () => root.provider.refresh(),
    get query() {
      return readChannel(root.provider.store.query.state);
    },
    get rows() {
      return readChannel(root.provider.store.result.state).rows;
    },
    get status() {
      return resolveDisplayStatus(
        scope.query,
        readChannel(root.provider.store.result.state),
      );
    },
    get pending() {
      return (
        readChannel(root.provider.store.result.state).pendingRequestId !== null
      );
    },
    get selection() {
      return readChannel(root.provider.store.selection.state);
    },
    get filters() {
      const { handles } = root.inputs;
      const filters = cache.get(handles) ?? createFilters(handles);
      cache.set(handles, filters);
      return filters;
    },
  };
  return scope as unknown as DataViewsScope<never>;
}
