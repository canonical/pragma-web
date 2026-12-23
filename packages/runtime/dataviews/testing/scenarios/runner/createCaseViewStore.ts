import type { SavedView } from "../../../src/lib/views/index.js";
import buildStoredView from "../../buildStoredView.js";
import createStandInViewStore from "../../createStandInViewStore.js";
import type { CaseView } from "../cases/index.js";
import type { CaseViewStore } from "./types.js";

/**
 * Create a view store over a case's views, which another tab can change: a
 * write or a removal against a view changed since it was read is a conflict.
 *
 * @note Impure: holds the views, and changes them as it is told.
 */
export default function createCaseViewStore(
  seed: readonly CaseView[],
  unreadable?: string,
): CaseViewStore {
  const views = new Map<string, SavedView>(
    seed.map((view) => [view.id, buildStoredView(view)]),
  );
  let refusal = unreadable;
  const listeners = new Set<() => void>();
  /** Keep a view's next revision, and tell whoever listens. */
  const keep = (id: string, changes: Partial<SavedView>): SavedView => {
    const view = buildStoredView({ ...views.get(id), ...changes });
    const next = { ...view, revision: view.revision + 1 };
    views.set(id, next);
    for (const listener of [...listeners]) listener();
    return next;
  };
  return {
    store: createStandInViewStore({
      list: async () => {
        if (refusal !== undefined) throw new Error(refusal);
        return { views: [...views.values()], unreadable: [] };
      },
      get: async (id) => {
        const view = views.get(id);
        return view === undefined
          ? { status: "missing" }
          : { status: "found", view };
      },
      create: async ({ id, name, query, presentation }) => ({
        status: "saved",
        view: keep(id, { id, name, query, presentation }),
      }),
      update: async ({ id, revision }, changes) => {
        const view = buildStoredView(views.get(id));
        return view.revision === revision
          ? { status: "saved", view: keep(id, changes) }
          : { status: "conflict", view };
      },
      remove: async ({ id, revision }) => {
        const view = buildStoredView(views.get(id));
        if (view.revision !== revision) return { status: "conflict", view };
        views.delete(id);
        return { status: "removed" };
      },
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    }),
    allow: () => {
      refusal = undefined;
    },
    change: (id, query) => {
      keep(id, { query });
    },
  };
}
