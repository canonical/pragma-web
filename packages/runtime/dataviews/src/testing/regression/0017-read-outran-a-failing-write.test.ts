/**
 * Regression: a change whose write is still in flight is kept through a
 * read that lands before the write is answered.
 *
 * Before the fix, a key was kept through a read only while its change was
 * newer than the last flush or its write had already failed. A store with
 * independent requests could answer a read begun after the write was sent
 * before answering the write, so the read reverted the change; when the
 * write then failed, the layer held the read's value and the retry sent a
 * removal instead of the change.
 */

import { describe, expect, it, vi } from "vitest";
import {
  createStandInPersistor,
  flushPreferences,
  installFakeClock,
} from "../../../testing/index.js";
import {
  createPresentation,
  type Persistor,
  type PreferenceResult,
  WRITE_DELAY,
} from "../../lib/presentation/index.js";

describe("regression 0017 — a read outran a failing write", () => {
  it("keeps the change, reports the failure and retries the change itself", async () => {
    installFakeClock();
    let failWrite: (error: Error) => void = () => {};
    const patchPresentation = vi
      .fn<Persistor["patchPresentation"]>()
      .mockImplementationOnce(
        () =>
          new Promise<PreferenceResult>((_, reject) => {
            failWrite = reject;
          }),
      )
      .mockResolvedValue({ status: "saved" });
    let notifyChange = (): void => {};
    const presentation = createPresentation({
      store: createStandInPersistor({
        readPresentation: async () => ({ "table.t.width": 90 }),
        patchPresentation,
        subscribe: (listener) => {
          notifyChange = listener;
          return () => {};
        },
      }),
    });
    const release = presentation.observe();
    await vi.waitFor(() => {
      expect(presentation.state.get().presentation).toEqual({
        "table.t.width": 90,
      });
    });
    presentation.arrange({ "table.t.width": 120 });
    await vi.advanceTimersByTimeAsync(WRITE_DELAY);
    expect(patchPresentation).toHaveBeenCalledTimes(1);
    // Another tab's notice: a read begun after the write was sent lands
    // first, still carrying the stored value.
    notifyChange();
    await vi.advanceTimersByTimeAsync(0);
    expect(presentation.state.get().presentation).toEqual({
      "table.t.width": 120,
    });
    failWrite(new Error("500"));
    await flushPreferences(patchPresentation);
    expect(presentation.state.get().presentationReason).toBe("500");
    expect(presentation.state.get().presentation).toEqual({
      "table.t.width": 120,
    });
    presentation.refresh();
    await flushPreferences(patchPresentation);
    expect(presentation.state.get().presentationReason).toBeNull();
    expect(patchPresentation).toHaveBeenLastCalledWith("default", {
      "table.t.width": 120,
    });
    release();
  });
});
