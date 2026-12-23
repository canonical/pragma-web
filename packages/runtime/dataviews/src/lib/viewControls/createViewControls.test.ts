import { describe, expect, it, vi } from "vitest";
import {
  buildStoredView,
  createDeferred,
  createMachineProvider,
  createStandInPersistor,
  createStandInViewStore,
  observeUntilFinished,
  waitForState,
} from "../../../testing/index.js";
import { resolveLabels } from "../labels/index.js";
import { resolveMessages } from "../messages/index.js";
import type { Persistor } from "../presentation/index.js";
import type { ViewStore, ViewUpdateResult } from "../views/index.js";
import createViewControls from "./createViewControls.js";
import type { ViewControlsState } from "./types.js";

const failed = buildStoredView({
  id: "v-failed",
  name: "Failed",
  query: "status=failed",
});
const running = buildStoredView({
  id: "v-running",
  name: "Running",
  query: "status=running",
});

/** The controls over a store of two views that answers as a test says. */
const createHarness = (
  overrides: Partial<ViewStore> = {},
  persistor?: Persistor,
) => {
  const views = [failed, running];
  const listeners = new Set<() => void>();
  const { provider, collection } = createMachineProvider({
    views: createStandInViewStore({
      list: async () => ({ views: [...views], unreadable: [] }),
      get: async (id) => {
        const view = views.find((one) => one.id === id);
        return view === undefined
          ? { status: "missing" }
          : { status: "found", view };
      },
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      ...overrides,
    }),
    ...(persistor === undefined ? {} : { persistor }),
  });
  const controls = createViewControls({
    provider,
    messages: resolveMessages(),
    names: resolveLabels(collection),
    announcer: { announce: vi.fn() },
  });
  const read = controls.state.get;
  /** Wait until the controls show something. */
  const reach = (
    check: (state: ViewControlsState) => boolean,
    awaited: string,
  ): Promise<void> =>
    waitForState(controls.state.subscribe, () => check(read()), awaited);
  return {
    controls,
    provider,
    listeners,
    read,
    reach,
    /** Move the query from the open view's. */
    filterBy: (status: "failed" | "running" | "stopped") => {
      provider.store.query.setPredicate({
        field: "status",
        operator: "isAny",
        operands: [status],
      });
    },
    /** The view leaves the store, as another tab would delete it. */
    drop: (id: string) => {
      views.splice(
        views.findIndex((view) => view.id === id),
        1,
      );
      for (const listener of [...listeners]) listener();
    },
  };
};

/** The controls once the views are listed, with one of them open. */
const createOpened = async (
  overrides: Partial<ViewStore> = {},
  persistor?: Persistor,
) => {
  const harness = createHarness(overrides, persistor);
  observeUntilFinished(harness.controls);
  await harness.reach(({ picker }) => !picker.disabled, "the listing");
  harness.controls.open(failed.id);
  await harness.reach(({ picker }) => picker.value === failed.id, "the view");
  harness.controls.focused();
  return harness;
};

/** Where focus goes from a control that may be gone. */
const askFrom = (id: string) => ({
  kind: "first",
  ids: [id, "view", "refresh"],
});

describe("createViewControls", () => {
  it("refuses a provider given no views", () => {
    const { provider, collection } = createMachineProvider();
    expect(() =>
      createViewControls({
        provider,
        messages: resolveMessages(),
        names: resolveLabels(collection),
        announcer: { announce: vi.fn() },
      }),
    ).toThrow("requires the views port");
  });

  it("reads the store only once observed, and hears it until the last observer stops", async () => {
    const { controls, listeners, read, reach } = createHarness();
    expect(read()).toMatchObject({ idle: true, busy: false, notices: [] });
    const stop = controls.observe();
    expect(read()).toMatchObject({
      idle: false,
      busy: true,
      notices: ["Loading saved views…"],
    });
    await reach(({ busy }) => !busy, "the listing");
    expect(read().picker).toEqual({
      id: "view",
      value: "",
      options: [
        { value: "", label: "No saved view", disabled: true },
        { value: "v-failed", label: "Failed", disabled: false },
        { value: "v-running", label: "Running", disabled: false },
      ],
      disabled: false,
      note: null,
    });
    stop();
    expect(listeners.size).toBe(0);
  });

  it("opens a view, and notes that the query moved from it until it is reverted", async () => {
    const { controls, filterBy, read } = await createOpened();
    expect(read().picker.options).toHaveLength(2);
    expect(read().status).toBe('Opened "Failed".');
    filterBy("running");
    expect(read()).toMatchObject({ picker: { note: "Modified" }, status: "" });
    controls.choose("revert");
    expect(read().picker.note).toBeNull();
    // Nothing is left to revert, so focus moves on.
    expect(read().focus).toEqual(askFrom("revert"));
  });

  it("takes new words, and keeps its own without any", () => {
    const { controls, read } = createHarness();
    controls.update({ messages: resolveMessages({ saveView: "Keep" }) });
    controls.update({});
    expect(read().actions.at(0)?.label).toBe("Keep");
  });

  it("says why the arrangement is not saved, and tries it again with the views", async () => {
    const patchPresentation = vi
      .fn<Persistor["patchPresentation"]>()
      .mockRejectedValueOnce(new Error("full"))
      .mockResolvedValue({ status: "saved" });
    const { controls, provider, read, reach } = await createOpened(
      {},
      createStandInPersistor({ patchPresentation }),
    );
    provider.store.preferences.arrange({ "table.t.width.name": 120 });
    await reach(({ notices }) => notices.length > 0, "the notice");
    expect(read().notices).toEqual([
      "The arrangement is not being saved: full.",
    ]);
    expect(read().actions.at(-1)?.id).toBe("refresh");
    controls.choose("refresh");
    await reach(({ notices }) => notices.length === 0, "the arrangement");
    // Its button left, and the focus on it goes to the select.
    expect(read().focus).toEqual(askFrom("refresh"));
  });

  describe("a dialog", () => {
    it("names a new view, and closes once it is saved", async () => {
      const create = vi.fn<ViewStore["create"]>(async (draft) => ({
        status: "saved",
        view: buildStoredView(draft),
      }));
      const { controls, read, reach } = await createOpened({ create });
      controls.choose("save-as");
      expect(read().dialogs.saveAs).toMatchObject({ open: true, name: "" });
      controls.type("Busy");
      expect(read().dialogs.saveAs.name).toBe("Busy");
      controls.submit();
      await reach(({ dialogs }) => !dialogs.saveAs.open, "the dialog closing");
      expect(create.mock.calls.at(0)?.at(0)).toMatchObject({ name: "Busy" });
      expect(read()).toMatchObject({
        status: 'Saved "Busy".',
        dialogs: { saveAs: { name: "" } },
        focus: askFrom("save-as"),
      });
    });

    it("refuses an empty name, until it is edited or submitted again", async () => {
      const { controls, read, reach } = await createOpened();
      const isRefused = ({ dialogs }: ViewControlsState): boolean =>
        dialogs.saveAs.refusal !== null;
      controls.choose("save-as");
      controls.submit();
      await reach(isRefused, "the refusal");
      expect(read().dialogs.saveAs).toMatchObject({
        open: true,
        refusal: "A view needs a name.",
      });
      // Taken back first, so a binding is told of the same one again.
      controls.submit();
      expect(isRefused(read())).toBe(false);
      await reach(isRefused, "the refusal, again");
      controls.type("Busy");
      expect(isRefused(read())).toBe(false);
    });

    it("starts a rename with the view's name, and stays open where another is taken", async () => {
      const { controls, read, reach } = await createOpened();
      controls.choose("rename");
      expect(read().dialogs.rename).toMatchObject({
        open: true,
        name: "Failed",
      });
      controls.type("Running");
      controls.submit();
      await reach(
        ({ dialogs }) => dialogs.rename?.refusal !== null,
        "the refusal",
      );
      expect(read().dialogs.rename).toMatchObject({
        open: true,
        refusal: 'A view named "Running" already exists.',
      });
    });

    it("stays open for a second try where the view changed elsewhere, under its new name", async () => {
      const update = vi
        .fn<ViewStore["update"]>()
        .mockResolvedValueOnce({
          status: "conflict",
          view: { ...failed, name: "Theirs", revision: 2 },
        })
        .mockImplementation(async (_, changes) => ({
          status: "saved",
          view: buildStoredView({ ...failed, ...changes }),
        }));
      const { controls, read, reach } = await createOpened({ update });
      controls.choose("rename");
      controls.submit();
      await reach(({ status }) => status.startsWith("Not"), "the conflict");
      // The dialog hears its answer just after the status does.
      await new Promise((resume) => setImmediate(resume));
      expect(read().dialogs.rename).toMatchObject({
        open: true,
        name: "Theirs",
      });
      // An open dialog keeps the focus.
      expect(read().focus).toBeNull();
      controls.submit();
      await reach(({ dialogs }) => dialogs.rename?.open === false, "the end");
      expect(update).toHaveBeenLastCalledWith(
        expect.objectContaining({ revision: 2 }),
        { name: "Theirs" },
      );
    });

    it("asks before deleting, and leaves with the view", async () => {
      const { controls, read, reach } = await createOpened();
      controls.choose("remove");
      expect(read().dialogs.remove?.open).toBe(true);
      controls.submit();
      await reach(({ dialogs }) => dialogs.remove === null, "the deletion");
      expect(read()).toMatchObject({
        status: "View deleted.",
        picker: { value: "" },
        focus: askFrom("remove"),
      });
    });

    it("closes where the deletion failed, whose status says why", async () => {
      const { controls, read, reach } = await createOpened({
        remove: () => Promise.reject(new Error("full")),
      });
      controls.choose("remove");
      controls.submit();
      await reach(({ dialogs }) => dialogs.remove?.open === false, "the end");
      expect(read()).toMatchObject({
        status: "Not deleted: full.",
        focus: askFrom("remove"),
      });
    });

    it("closes as its view is deleted elsewhere, or another is opened", async () => {
      const { controls, drop, read, reach } = await createOpened();
      controls.choose("rename");
      controls.type("Mine");
      controls.open(running.id);
      await reach(({ picker }) => picker.value === running.id, "the other");
      expect(read().dialogs.rename).toMatchObject({
        open: false,
        name: "Running",
      });
      controls.choose("remove");
      drop(running.id);
      await reach(({ picker }) => picker.value === "", "the deletion");
      expect(read().dialogs.remove).toBeNull();
      expect(read().focus).toEqual(askFrom("remove"));
    });

    it("closes with the platform, and forgets what was typed", async () => {
      const { controls, read } = await createOpened();
      controls.choose("save-as");
      controls.type("Busy");
      // Another dialog's close says nothing of this one.
      controls.close("rename");
      expect(read().dialogs.saveAs).toMatchObject({ open: true, name: "Busy" });
      controls.close("save-as");
      expect(read().dialogs.saveAs).toMatchObject({ open: false, name: "" });
      expect(read().focus).toEqual(askFrom("save-as"));
    });

    it("hears no answer meant for one that closed", async () => {
      const { controls, read, reach } = await createOpened();
      const refusals = new Set<string | null>();
      controls.state.subscribe(() => {
        refusals.add(read().dialogs.saveAs.refusal);
      });
      controls.choose("save-as");
      controls.submit();
      controls.close("save-as");
      controls.choose("save-as");
      controls.type("Running");
      // Answered in turn, so the first answer came before this one.
      controls.submit();
      await reach(
        ({ dialogs }) => dialogs.saveAs.refusal !== null,
        "an answer",
      );
      expect([...refusals]).toEqual([
        null,
        'A view named "Running" already exists.',
      ]);
    });

    it("takes no name and no answer while none stands open", async () => {
      const { controls, read } = await createOpened();
      const before = read();
      controls.type("Busy");
      controls.submit();
      expect(read()).toBe(before);
    });

    it("has nothing to rename with no view open", async () => {
      const { controls, read, reach } = createHarness();
      observeUntilFinished(controls);
      await reach(({ busy }) => !busy, "the listing");
      controls.choose("rename");
      controls.submit();
      await reach(({ status }) => status !== "", "the answer");
      expect(read().dialogs.rename).toBeNull();
    });
  });

  describe("focus", () => {
    /** The controls with a save under way, and the way to answer it. */
    const createSaving = async () => {
      const answer = createDeferred<ViewUpdateResult>();
      const harness = await createOpened({ update: () => answer.promise });
      harness.filterBy("running");
      harness.controls.arrive("save");
      harness.controls.choose("save");
      await harness.reach(({ pending }) => pending, "the save");
      return { ...harness, answer };
    };

    it("waits for a command in flight, then leaves a button that is done", async () => {
      const { answer, controls, filterBy, read, reach } = await createSaving();
      expect(read()).toMatchObject({ busy: true, focus: null });
      // The disabled button lost the focus meanwhile, and the query moved.
      controls.leave();
      filterBy("failed");
      answer.resolve({
        status: "saved",
        view: { ...failed, query: "status=running", revision: 2 },
      });
      await reach(({ pending }) => !pending, "the outcome");
      expect(read().focus).toEqual(askFrom("save"));
      controls.focused();
      expect(read().focus).toBeNull();
    });

    it("comes back to a button that can be pressed again", async () => {
      const { answer, controls, read, reach } = await createSaving();
      // A press is told once it is over, after what it chose.
      controls.arrive("save");
      answer.resolve({ status: "conflict", view: { ...failed, revision: 2 } });
      await reach(({ pending }) => !pending, "the outcome");
      expect(read().actions.at(0)).toMatchObject({
        label: "Overwrite",
        disabled: false,
      });
      expect(read().focus).toEqual(askFrom("save"));
    });

    it("stays on the control a reader went on to meanwhile", async () => {
      const { answer, controls, read, reach } = await createSaving();
      controls.arrive("view");
      answer.resolve({ status: "conflict", view: { ...failed, revision: 2 } });
      await reach(({ pending }) => !pending, "the outcome");
      expect(read().focus).toBeNull();
    });

    it("returns to a dialog's button once the command it closed over is done", async () => {
      const { answer, controls, read, reach } = await createSaving();
      controls.choose("save-as");
      controls.close("save-as");
      expect(read().focus).toBeNull();
      answer.resolve({ status: "missing" });
      await reach(({ pending }) => !pending, "the outcome");
      expect(read().focus).toEqual(askFrom("save-as"));
    });

    it("leaves a button the query disables, and only that", async () => {
      const { controls, filterBy, read } = await createOpened();
      filterBy("running");
      controls.arrive("view");
      filterBy("failed");
      expect(read().focus).toBeNull();
      filterBy("running");
      controls.arrive("save");
      filterBy("stopped");
      expect(read().focus).toBeNull();
      filterBy("failed");
      expect(read().focus).toEqual(askFrom("save"));
      controls.focused();
      // It asked once: nothing is held any more.
      filterBy("running");
      filterBy("failed");
      expect(read().focus).toBeNull();
    });

    it("forgets a control that focus left", async () => {
      const { controls, filterBy, read } = await createOpened();
      filterBy("running");
      controls.arrive("save");
      controls.leave();
      filterBy("failed");
      expect(read().focus).toBeNull();
    });

    it("asks for none as it is observed again", async () => {
      const { controls, filterBy, read, reach } = createHarness();
      const stop = controls.observe();
      await reach(({ picker }) => !picker.disabled, "the listing");
      controls.open(failed.id);
      await reach(({ picker }) => picker.value !== "", "the view");
      filterBy("running");
      controls.arrive("save");
      stop();
      filterBy("failed");
      observeUntilFinished(controls);
      expect(read().focus).toBeNull();
    });
  });
});
