import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createDeferred,
  createStandInPersistor,
  installFakeClock,
} from "../../../testing/index.js";
import { WRITE_DEADLINE, WRITE_DELAY } from "./constants.js";
import createPreferenceLayer from "./createPreferenceLayer.js";
import createPreferenceWriter from "./createPreferenceWriter.js";
import type { Persistor, PreferenceResult } from "./types.js";

beforeEach(() => {
  installFakeClock();
});

/** A writer over a stand-in store, with its write and the two callbacks spied. */
const createWriterOver = (store: Persistor) => {
  const writes = vi.spyOn(store, "patchPresentation");
  const publish = vi.fn();
  const forget = vi.fn();
  const writer = createPreferenceWriter({ store, publish, forget });
  return { writer, writes, publish, forget };
};

describe("createPreferenceWriter", () => {
  it("applies a change at once and writes a burst merged by target after the delay", async () => {
    const { writer, writes, publish } = createWriterOver(
      createStandInPersistor(),
    );
    const kept = { layer: createPreferenceLayer(), target: "default" as const };
    const view = { layer: createPreferenceLayer(), target: { view: "v1" } };
    writer.persist(kept, { "table.t.a": 1 });
    expect(kept.layer.values).toEqual({ "table.t.a": 1 });
    await vi.advanceTimersByTimeAsync(WRITE_DELAY - 1);
    writer.persist(kept, { "table.t.b": 2 });
    writer.persist(view, { "table.t.c": 3 });
    await vi.advanceTimersByTimeAsync(WRITE_DELAY - 1);
    expect(writes).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(writes.mock.calls).toEqual([
      ["default", { "table.t.a": 1, "table.t.b": 2 }],
      [{ view: "v1" }, { "table.t.c": 3 }],
    ]);
    expect(publish).toHaveBeenCalledTimes(2);
    expect(writer.flushed).toBe(3);
    expect(writer.changed).toBe(3);
    expect(writer.failure).toBe("");
  });

  it("writes a burst that keeps coming once its deadline passes", async () => {
    const { writer, writes } = createWriterOver(createStandInPersistor());
    const kept = { layer: createPreferenceLayer(), target: "default" as const };
    for (let step = 0; step < WRITE_DEADLINE / 100; step += 1) {
      writer.persist(kept, { "table.t.width": step });
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(writes).toHaveBeenCalledTimes(1);
  });

  it("writes on the next turn a burst held past its deadline", async () => {
    const { writer, writes } = createWriterOver(createStandInPersistor());
    const kept = { layer: createPreferenceLayer(), target: "default" as const };
    writer.persist(kept, { "table.t.a": 1 });
    vi.setSystemTime(Date.now() + WRITE_DEADLINE * 2);
    writer.persist(kept, { "table.t.a": 2 });
    await vi.advanceTimersByTimeAsync(0);
    expect(writes.mock.calls).toEqual([["default", { "table.t.a": 2 }]]);
  });

  it("writes on demand, and forgets a target the store no longer has", async () => {
    const { writer, writes, forget } = createWriterOver(
      createStandInPersistor({
        patchPresentation: async () => ({ status: "missing" }),
      }),
    );
    const target = { view: "gone" };
    writer.persist(
      { layer: createPreferenceLayer(), target },
      { "table.t.a": 1 },
    );
    writer.flush();
    writer.flush();
    expect(writes).toHaveBeenCalledTimes(1);
    await vi.runAllTimersAsync();
    expect(writes).toHaveBeenCalledTimes(1);
    expect(forget).toHaveBeenCalledWith(target);
  });

  it("marks a failed write's keys failed, and reports why", async () => {
    const { writer, publish } = createWriterOver(
      createStandInPersistor({
        patchPresentation: async () => {
          throw new Error("quota exceeded");
        },
      }),
    );
    const kept = { layer: createPreferenceLayer(), target: "default" as const };
    writer.persist(kept, { "table.t.a": 1 });
    writer.flush();
    await vi.runAllTimersAsync();
    expect(kept.layer.listUnsaved()).toEqual({ "table.t.a": 1 });
    expect(writer.failure).toBe("quota exceeded");
    expect(publish).toHaveBeenCalledTimes(1);
  });

  it("leaves a key changed since its write to the change that owns it", async () => {
    const answer = createDeferred<PreferenceResult>();
    const { writer } = createWriterOver(
      createStandInPersistor({
        patchPresentation: () => answer.promise,
      }),
    );
    const kept = { layer: createPreferenceLayer(), target: "default" as const };
    writer.persist(kept, { "table.t.a": 1, "table.t.b": 1 });
    writer.flush();
    writer.persist(kept, { "table.t.a": 2 });
    answer.reject(new Error("offline"));
    await vi.advanceTimersByTimeAsync(0);
    expect(kept.layer.listUnsaved()).toEqual({ "table.t.b": 1 });
  });

  it("sends again a layer's failed keys, and nothing for a layer with none", async () => {
    const { writer, writes } = createWriterOver(createStandInPersistor());
    const failed = createPreferenceLayer();
    failed.change({ "table.t.a": 1 }, 1);
    failed.markFailed(["table.t.a"]);
    writer.resend({ layer: createPreferenceLayer(), target: "default" });
    writer.resend({ layer: failed, target: { view: "v1" } });
    await vi.runAllTimersAsync();
    expect(writes.mock.calls).toEqual([[{ view: "v1" }, { "table.t.a": 1 }]]);
    expect(failed.hasFailed()).toBe(false);
  });

  it("clears a scope at once in one call, dropping the changes gathering in it", async () => {
    const store = createStandInPersistor();
    const clears = vi.spyOn(store, "clearPresentation");
    const { writer, writes } = createWriterOver(store);
    const kept = { layer: createPreferenceLayer(), target: "default" as const };
    writer.persist(kept, { "table.t.hidden": ["a"], "table.u.order": ["b"] });
    writer.clear(kept, ["table.t", "table.v"]);
    expect(kept.layer.values).toEqual({ "table.u.order": ["b"] });
    expect(clears.mock.calls).toEqual([["default", ["table.t", "table.v"]]]);
    writer.flush();
    expect(writes.mock.calls).toEqual([
      ["default", { "table.u.order": ["b"] }],
    ]);
    // A scope over everything gathered leaves nothing to write.
    writer.persist(kept, { "table.u.order": ["c"] });
    writer.clear(kept, undefined);
    writer.flush();
    expect(writes).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(0);
    expect(kept.layer.hasFailed()).toBe(false);
  });

  it("retries a failed clear, then writes again the keys changed since", async () => {
    const failing = createDeferred<PreferenceResult>();
    const store = createStandInPersistor({
      clearPresentation: () => failing.promise,
    });
    const clears = vi.spyOn(store, "clearPresentation");
    const { writer, writes } = createWriterOver(store);
    const kept = { layer: createPreferenceLayer(), target: "default" as const };
    writer.clear(kept, ["table.t"]);
    failing.reject(new Error("storage is full"));
    await vi.advanceTimersByTimeAsync(0);
    writer.persist(kept, { "table.t.width": 90 });
    writer.flush();
    writer.resend(kept);
    writer.flush();
    expect(clears.mock.calls).toEqual([
      ["default", ["table.t"]],
      ["default", ["table.t"]],
    ]);
    expect(writes.mock.calls.at(-1)).toEqual([
      "default",
      { "table.t.width": 90 },
    ]);
  });

  it("keeps a failed clear's keys to clear again, and forgets a missing target", async () => {
    const failing = createDeferred<PreferenceResult>();
    const store = createStandInPersistor({
      clearPresentation: () => failing.promise,
    });
    const { writer, writes, forget } = createWriterOver(store);
    const kept = { layer: createPreferenceLayer(), target: "default" as const };
    writer.persist(kept, { "table.t.hidden": ["a"] });
    writer.flush();
    writer.clear(kept, ["table.t.hidden"]);
    failing.reject(new Error("storage is full"));
    await vi.advanceTimersByTimeAsync(0);
    expect(kept.layer.hasFailed()).toBe(true);
    expect(writer.failure).toBe("storage is full");
    writer.resend(kept);
    writer.flush();
    expect(writes.mock.calls.at(-1)).toEqual([
      "default",
      { "table.t.hidden": undefined },
    ]);
    const view = { layer: createPreferenceLayer(), target: { view: "gone" } };
    const missing = createWriterOver(
      createStandInPersistor({
        clearPresentation: async () => ({ status: "missing" }),
      }),
    );
    missing.writer.persist(view, { "table.t.hidden": ["a"] });
    missing.writer.clear(view, ["table"]);
    await vi.advanceTimersByTimeAsync(0);
    expect(missing.forget).toHaveBeenCalledWith({ view: "gone" });
    expect(forget).not.toHaveBeenCalled();
  });
});
