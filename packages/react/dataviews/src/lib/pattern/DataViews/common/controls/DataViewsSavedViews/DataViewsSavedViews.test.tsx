/**
 * The connected saved-views control over a store kept in memory — a test
 * double, which the shipped store never falls back to — so every outcome
 * can be brought about on cue: a conflict, a rejection, an unreadable
 * record.
 */

import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
  createSavedViews,
  type DataViewsProvider,
  type SavedView,
  type ViewStore,
} from "@canonical/dataviews-core";
import {
  buildStoredView,
  readProviderHost,
} from "@canonical/dataviews-core/testing";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import {
  createMemoryViewStore,
  type IdentifiedRecord as Row,
  renderAtRest,
} from "../../../../../../../testing/index.js";
import * as entry from "../../../../../../index.js";
import DataViews from "../../../Provider.js";
import DataViewsSavedViews from "./DataViewsSavedViews.js";
import type { DataViewsSavedViewsProps } from "./types.js";

const collection = createCollection({
  identify: (row: Row) => row.id,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
  ],
});

type Fields = typeof collection.schema.fields;

/** Restrict the query by status, as a filter control would. */
const setStatus = (
  provider: DataViewsProvider<Fields, Row>,
  operands: readonly ("failed" | "running")[],
): void => {
  act(() => {
    readProviderHost(provider).setPredicate({
      field: "status",
      operator: "isAny",
      operands,
    });
  });
};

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

/**
 * A provider over an empty local source, with its views in `store`.
 */
const createProviderOver = (store: ViewStore): DataViewsProvider<Fields, Row> =>
  createDataViewsProvider({
    collection,
    source: createArraySource({ rows: [], collection }),
    views: createSavedViews(store),
  });

/** The control over `provider`, in StrictMode as an application mounts it. */
const composeControl = (
  provider: DataViewsProvider<Fields, Row>,
  props: DataViewsSavedViewsProps = {},
) => (
  <StrictMode>
    <DataViews provider={provider}>
      <DataViewsSavedViews {...props} />
    </DataViews>
  </StrictMode>
);

const mount = (store: ViewStore, props: DataViewsSavedViewsProps = {}) => {
  const provider = createProviderOver(store);
  const rendered = render(composeControl(provider, props));
  return { provider, ...rendered };
};

/** The control once it is no longer busy: its views are listed. */
const mountListed = async (store: ViewStore) => {
  const provider = createProviderOver(store);
  const rendered = await renderAtRest(composeControl(provider));
  return { provider, ...rendered };
};

const getGroup = () => screen.getByRole("group", { name: "Saved views" });
const getSelect = () =>
  screen.getByRole<HTMLSelectElement>("combobox", {
    name: "View",
  });
const getButton = (name: string) => screen.getByRole("button", { name });
const queryStatus = () => getGroup().querySelector('.status[role="status"]');
const queryNotices = () => getGroup().querySelector('.notices[role="status"]');

const choose = async (view: SavedView): Promise<void> => {
  // A view is offered once the store has listed it.
  await within(getSelect()).findByRole("option", { name: view.name });
  fireEvent.change(getSelect(), { target: { value: view.id } });
  await waitFor(() => {
    expect(getSelect()).toHaveValue(view.id);
  });
};

/** The control with a save waiting on the store, said as pending. */
const mountSaving = async (): Promise<void> => {
  const { store } = createMemoryViewStore([failed]);
  const gated: ViewStore = {
    ...store,
    update: () => new Promise(() => {}),
  };
  const { provider } = await mountListed(gated);
  await choose(failed);
  setStatus(provider, ["running"]);
  fireEvent.click(getButton("Save"));
  await waitFor(() => {
    expect(queryStatus()).toHaveTextContent("Saving…");
  });
};

describe("DataViewsSavedViews", () => {
  it("is exported from the package by name", () => {
    expect(Reflect.get(entry, "DataViewsSavedViews")).toBe(DataViewsSavedViews);
  });

  it("fails clearly outside a DataViews root, named as it is imported", () => {
    expect(() => render(<DataViewsSavedViews />)).toThrow(
      "DataViewsSavedViews must be used inside a DataViews root",
    );
  });

  it("is a named group that takes its root's native props and focus handlers", async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const provider = createProviderOver(createMemoryViewStore().store);
    render(
      <DataViews provider={provider}>
        <DataViewsSavedViews
          label="Machine views"
          className="toolbar"
          data-testid="views"
          style={{ order: 1 }}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      </DataViews>,
    );
    const root = screen.getByRole("group", { name: "Machine views" });
    expect(root.tagName).toBe("FIELDSET");
    expect(root).toHaveClass("ds", "data-views-saved-views", "toolbar");
    expect(root).toHaveAttribute("data-testid", "views");
    expect(root).toHaveStyle({ order: "1" });
    const picker = within(root).getByRole("combobox");
    await waitFor(() => {
      expect(picker).toBeEnabled();
    });
    act(() => {
      picker.focus();
      picker.blur();
    });
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("disables every control it groups when disabled", async () => {
    mount(createMemoryViewStore([failed]).store, { disabled: true });
    await waitFor(() => {
      expect(queryNotices()).toHaveTextContent("");
    });
    expect(getSelect()).toBeDisabled();
  });

  it("keeps its statuses outside what is busy", async () => {
    await mountSaving();
    expect(getSelect().closest('[aria-busy="true"]')).not.toBeNull();
    expect(queryStatus()?.closest('[aria-busy="true"]')).toBeNull();
    expect(queryNotices()?.closest('[aria-busy="true"]')).toBeNull();
  });

  it("opens a chosen view: its query applies, and it is the one shown", async () => {
    const { provider } = await mountListed(
      createMemoryViewStore([failed, running]).store,
    );
    await choose(failed);
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
    await waitFor(() => {
      expect(queryStatus()).toHaveTextContent('Opened "Failed".');
    });
    // The placeholder goes once a view is open.
    expect(within(getSelect()).queryByText("No saved view")).toBeNull();
  });

  it("holds the name form's submit while a command is in flight", async () => {
    const { store } = createMemoryViewStore([failed]);
    let answer = (): void => {};
    const gated: ViewStore = {
      ...store,
      create: (draft) =>
        new Promise((settle) => {
          answer = () => {
            void store.create(draft).then(settle);
          };
        }),
    };
    await mountListed(gated);
    fireEvent.click(getButton("Save as…"));
    const form = screen.getByRole("form", { name: "Save as a new view" });
    const name = within(form).getByRole("textbox", { name: "Name" });
    fireEvent.change(name, { target: { value: "Running machines" } });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(
        within(form).getByRole("button", { name: "Save view" }),
      ).toBeDisabled();
    });
    act(() => {
      answer();
    });
    await waitFor(() => {
      expect(queryStatus()).toHaveTextContent('Saved "Running machines".');
    });
  });

  it("saves the query as a new view, refusing an empty or taken name beside the input", async () => {
    const { provider } = await mountListed(
      createMemoryViewStore([failed]).store,
    );
    setStatus(provider, ["running"]);
    fireEvent.click(getButton("Save as…"));
    const form = screen.getByRole("form", { name: "Save as a new view" });
    const name = within(form).getByRole<HTMLInputElement>("textbox", {
      name: "Name",
    });
    expect(name).toHaveFocus();
    // A name is required natively, and nothing bypasses the check: an
    // empty one never reaches the store.
    expect(form).not.toHaveAttribute("novalidate");
    expect(name).toBeRequired();
    expect(name).toBeInvalid();
    fireEvent.click(within(form).getByRole("button", { name: "Save view" }));
    expect(queryStatus()).toHaveTextContent("");
    expect(getSelect().options).toHaveLength(2);

    // A name submitted past the native check is refused by the
    // collection, which the input reports as its own validity.
    fireEvent.submit(form);
    await waitFor(() => {
      expect(name).toHaveAccessibleDescription("A view needs a name.");
    });
    expect(name).toBeInvalid();
    expect(name.validationMessage).toBe("A view needs a name.");
    expect(name).toHaveFocus();

    // Editing the name clears the refusal, until the next answer.
    fireEvent.change(name, { target: { value: " failed " } });
    expect(name).toBeValid();
    expect(name).not.toHaveAccessibleDescription();
    fireEvent.submit(form);
    await waitFor(() => {
      expect(name).toHaveAccessibleDescription(
        'A view named "Failed" already exists.',
      );
    });
    expect(name.validationMessage).toBe(
      'A view named "Failed" already exists.',
    );

    fireEvent.change(name, { target: { value: "Running machines" } });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(queryStatus()).toHaveTextContent('Saved "Running machines".');
    });
    await waitFor(() => {
      expect(getButton("Save as…")).toHaveFocus();
    });
    expect(screen.queryByRole("form")).toBeNull();
    expect(getSelect().selectedOptions.item(0)).toHaveTextContent(
      "Running machines",
    );
  });

  it("cancels a dialog with Escape, returning the focus to its command", async () => {
    await mountListed(createMemoryViewStore([failed]).store);
    await choose(failed);
    fireEvent.click(getButton("Save as…"));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), {
      key: "Escape",
    });
    expect(screen.queryByRole("form")).toBeNull();
    await waitFor(() => {
      expect(getButton("Save as…")).toHaveFocus();
    });

    fireEvent.click(getButton("Delete…"));
    const cancel = getButton("Cancel");
    fireEvent.keyDown(cancel, { key: "Enter" });
    expect(cancel).toBeInTheDocument();
    fireEvent.keyDown(cancel, { key: "Escape" });
    await waitFor(() => {
      expect(getButton("Delete…")).toHaveFocus();
    });

    fireEvent.click(getButton("Rename…"));
    const name = screen.getByRole("textbox", { name: "Name" });
    fireEvent.keyDown(name, { key: "a" });
    fireEvent.click(getButton("Cancel"));
    await waitFor(() => {
      expect(getButton("Rename…")).toHaveFocus();
    });
  });

  it("keeps a dialog open that was opened again before its closing was told", async () => {
    await mountListed(createMemoryViewStore([failed]).store);
    await choose(failed);
    for (const name of ["Save as…", "Rename…", "Delete…"]) {
      fireEvent.click(getButton(name));
      const dialog = screen.getByRole<HTMLDialogElement>("dialog");
      // Chromium tells of the last closing a frame late.
      fireEvent(dialog, new Event("close"));
      expect(dialog.open).toBe(true);
      fireEvent.keyDown(getButton("Cancel"), { key: "Escape" });
    }
  });

  it("opens each dialog natively from its command", async () => {
    await mountListed(createMemoryViewStore([failed]).store);
    await choose(failed);
    for (const name of ["Save as…", "Rename…", "Delete…"]) {
      const command = getButton(name);
      expect(command).toHaveAttribute("command", "show-modal");
      const dialog = document.getElementById(
        command.getAttribute("commandfor") ?? "",
      );
      expect(dialog).toBeInstanceOf(HTMLDialogElement);
      fireEvent.click(command);
      expect(dialog).toHaveAttribute("open");
      fireEvent.keyDown(document.activeElement ?? document.body, {
        key: "Escape",
      });
      expect(dialog).not.toHaveAttribute("open");
    }
  });

  it("refuses a blank name natively, never asking the collection", async () => {
    await mountListed(createMemoryViewStore([failed]).store);
    fireEvent.click(getButton("Save as…"));
    const form = screen.getByRole("form", { name: "Save as a new view" });
    const name = within(form).getByRole("textbox", { name: "Name" });
    fireEvent.change(name, { target: { value: "   " } });
    expect(name).toBeInvalid();
    fireEvent.click(within(form).getByRole("button", { name: "Save view" }));
    expect(queryStatus()).toHaveTextContent("");
    expect(getSelect().options).toHaveLength(2);
  });

  it("says when views are unavailable, and tries again when asked", async () => {
    const { store } = createMemoryViewStore([failed]);
    let blocked = true;
    mount({
      ...store,
      list: () =>
        blocked
          ? Promise.reject(new Error("view storage is unavailable: blocked"))
          : store.list(),
    });
    await waitFor(() => {
      expect(queryNotices()).toHaveTextContent(
        "Saved views are unavailable: view storage is unavailable: blocked.",
      );
    });
    expect(getSelect()).toBeDisabled();
    expect(getButton("Save as…")).toBeDisabled();
    blocked = false;
    fireEvent.click(getButton("Try again"));
    await waitFor(() => {
      expect(getSelect()).toBeEnabled();
    });
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("hands the focus to Try again when the views become unavailable under it", async () => {
    const memory = createMemoryViewStore([failed]);
    let blocked = false;
    await mountListed({
      ...memory.store,
      list: () =>
        blocked
          ? Promise.reject(new Error("view storage is unavailable: blocked"))
          : memory.store.list(),
    });
    await choose(failed);
    getButton("Rename…").focus();
    blocked = true;
    act(() => {
      memory.elsewhere("nothing", {});
    });
    await waitFor(() => {
      expect(getButton("Try again")).toHaveFocus();
    });
  });

  it("leaves focus on the select a reader is pressing as a save fails", async () => {
    const { store } = createMemoryViewStore([failed]);
    let fail = (): void => {};
    const { provider } = await mountListed({
      ...store,
      update: () =>
        new Promise((_, reject) => {
          fail = () => reject(new Error("full"));
        }),
    });
    await choose(failed);
    setStatus(provider, ["running"]);
    getButton("Save").focus();
    fireEvent.click(getButton("Save"));
    await waitFor(() => {
      expect(queryStatus()).toHaveTextContent("Saving…");
    });
    fireEvent.pointerDown(getSelect());
    getSelect().focus();
    fail();
    await waitFor(() => {
      expect(queryStatus()).toHaveTextContent("Not saved: full.");
    });
    expect(getSelect()).toHaveFocus();
  });

  it("returns focus to a dialog's button once its command failed", async () => {
    const { store } = createMemoryViewStore([failed]);
    let fail = (): void => {};
    await mountListed({
      ...store,
      update: () =>
        new Promise((_, reject) => {
          fail = () => reject(new Error("full"));
        }),
    });
    await choose(failed);
    fireEvent.click(getButton("Rename…"));
    const submit = getButton("Rename");
    submit.focus();
    fireEvent.click(submit);
    await waitFor(() => {
      expect(submit).toBeDisabled();
    });
    // Chromium takes focus from a disabled button as it draws; jsdom does not.
    submit.blur();
    expect(document.body).toHaveFocus();
    fail();
    await waitFor(() => {
      expect(submit).toHaveFocus();
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("takes back only focus that was lost, never from another element the user moved it to", async () => {
    const { provider } = await mountListed(
      createMemoryViewStore([failed]).store,
    );
    await choose(failed);
    const elsewhere = document.createElement("button");
    document.body.append(elsewhere);
    onTestFinished(() => {
      elsewhere.remove();
    });
    for (const moved of [false, true]) {
      setStatus(provider, ["running"]);
      act(() => {
        getButton("Save").focus();
        // Focus leaving for nowhere, as a browser blurs a control it removes.
        getButton("Save").blur();
        if (moved) {
          elsewhere.focus();
        }
      });
      setStatus(provider, ["failed"]);
      expect(moved ? elsewhere : getSelect()).toHaveFocus();
    }
  });

  it("stops hearing the store once unmounted", async () => {
    const memory = createMemoryViewStore([failed]);
    const unsubscribe = vi.fn();
    const { unmount } = await mountListed({
      ...memory.store,
      subscribe: (listener) => {
        const stop = memory.store.subscribe(listener);
        return () => {
          unsubscribe();
          stop();
        };
      },
    });
    unmount();
    // StrictMode's rehearsal released once already; the kept mount now too.
    expect(unsubscribe).toHaveBeenCalledTimes(2);
  });
});
