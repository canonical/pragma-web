import { describe, expect, it, vi } from "vitest";
import { MACHINE_VIEWS } from "../cases/fixtures.js";
import createCaseViewStore from "./createCaseViewStore.js";

describe("createCaseViewStore", () => {
  it("lists the case's views, and saves over the revision read", async () => {
    const { store } = createCaseViewStore(MACHINE_VIEWS);
    const { views } = await store.list();
    expect(views.map(({ name }) => name)).toEqual(["Failed", "Running"]);
    await expect(
      store.update({ id: "failed", revision: 1 }, { query: "status=running" }),
    ).resolves.toMatchObject({
      status: "saved",
      view: { name: "Failed", query: "status=running", revision: 2 },
    });
  });

  it("answers a conflict once another tab has changed the view", async () => {
    const { store, change } = createCaseViewStore(MACHINE_VIEWS);
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    change("failed", "status=running");
    expect(listener).toHaveBeenCalledOnce();
    await expect(
      store.update({ id: "failed", revision: 1 }, { query: "" }),
    ).resolves.toMatchObject({
      status: "conflict",
      view: { query: "status=running" },
    });
    await expect(
      store.remove({ id: "failed", revision: 1 }),
    ).resolves.toMatchObject({ status: "conflict" });
    stop();
    change("failed", "");
    expect(listener).toHaveBeenCalledOnce();
  });

  it("removes a view, and says why it cannot be read", async () => {
    const { store } = createCaseViewStore(MACHINE_VIEWS);
    await expect(store.get("failed")).resolves.toMatchObject({
      status: "found",
      view: { name: "Failed" },
    });
    await store.remove({ id: "failed", revision: 1 });
    await expect(store.get("failed")).resolves.toEqual({ status: "missing" });
    await expect(store.list()).resolves.toMatchObject({
      views: [{ name: "Running" }],
    });
  });

  it("creates a view, and is read once it is allowed", async () => {
    const { store, allow } = createCaseViewStore([], "storage is blocked");
    await expect(store.list()).rejects.toThrow("storage is blocked");
    allow();
    const draft = { id: "v", name: "Mine", query: "", presentation: {} };
    await expect(store.create(draft)).resolves.toMatchObject({
      status: "saved",
      view: draft,
    });
    await expect(store.list()).resolves.toMatchObject({ views: [draft] });
  });
});
