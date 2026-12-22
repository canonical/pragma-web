import type {
  FilterHandle,
  FilterHandles,
  PredicateOperand,
} from "@canonical/dataviews-core";
import { resolveDisplayStatus } from "@canonical/dataviews-core/bindings";
import type { AnyScope, WideHandles, WideProvider } from "./context.js";
import readChannel from "./readChannel.js";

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

const createFilters = (handles: WideHandles): unknown =>
  Object.fromEntries(
    Object.entries(
      handles as Record<string, Record<string, FilterHandle<unknown>>>,
    ).map(([field, operators]) => [
      field,
      Object.fromEntries(
        Object.entries(operators).map(([operator, handle]) => [
          operator,
          createFilter(handle),
        ]),
      ),
    ]),
  );

const cache = new WeakMap<object, unknown>();

/** The scope a root puts in context: getters over its provider's channels. */
export default function createScope(
  getProvider: () => WideProvider,
  getHandles: () => WideHandles,
): AnyScope {
  const readQuery = () => readChannel(getProvider().store.query.state);
  const readAnswer = () => readChannel(getProvider().store.answer.state);
  return {
    get collection() {
      return getProvider().collection;
    },
    get capabilities() {
      return getProvider().capabilities;
    },
    get store() {
      return getProvider().store;
    },
    get views() {
      return getProvider().views;
    },
    get runAction() {
      return getProvider().runAction;
    },
    refresh: () => getProvider().refresh(),
    get query() {
      return readQuery();
    },
    get rows() {
      return readAnswer().rows;
    },
    get status() {
      return resolveDisplayStatus(readQuery(), readAnswer());
    },
    get pending() {
      return readAnswer().pendingRequestId !== null;
    },
    get selection() {
      return readChannel(getProvider().store.visit.state).selection;
    },
    get filters() {
      const handles = getHandles();
      let filters = cache.get(handles);
      if (filters === undefined) {
        filters = createFilters(handles);
        cache.set(handles, filters);
      }
      return filters as FilterHandles<never>;
    },
  };
}
