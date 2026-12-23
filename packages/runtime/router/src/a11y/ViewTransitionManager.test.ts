import { describe, expect, it, onTestFinished, vi } from "vitest";
import ViewTransitionManager from "./ViewTransitionManager.js";

describe("ViewTransitionManager", () => {
  it("falls back to a direct update when startViewTransition is unavailable", async () => {
    const update = vi.fn(async () => {});
    const manager = new ViewTransitionManager({});

    await manager.run(update);

    expect(update).toHaveBeenCalledTimes(1);
  });

  it("wraps updates in document.startViewTransition when available", async () => {
    const calls: string[] = [];
    const manager = new ViewTransitionManager({
      startViewTransition(update) {
        calls.push("start");

        const finished = Promise.resolve().then(() => {
          calls.push("finished");
        });

        void update();

        return { finished };
      },
    });

    await manager.run(async () => {
      calls.push("update");
    });

    expect(calls).toEqual(["start", "update", "finished"]);
  });

  it("waits for finished even when the transition callback does not run", async () => {
    const update = vi.fn(async () => {});
    const calls: string[] = [];
    const manager = new ViewTransitionManager({
      startViewTransition() {
        calls.push("start");

        return {
          finished: Promise.resolve().then(() => {
            calls.push("finished");
          }),
        };
      },
    });

    await manager.run(update);

    expect(update).not.toHaveBeenCalled();
    expect(calls).toEqual(["start", "finished"]);
  });

  it("settles quietly when the browser skips the transition", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    onTestFinished(() => {
      process.off("unhandledRejection", unhandled);
    });
    const update = vi.fn(async () => {});
    const manager = new ViewTransitionManager({
      startViewTransition(run) {
        void run();

        return {
          ready: Promise.reject(new Error("Transition was skipped")),
          finished: Promise.resolve(),
        };
      },
    });

    await manager.run(update);
    // Node reports an unhandled rejection once the microtasks have run.
    await new Promise((resolve) => setImmediate(resolve));

    expect(update).toHaveBeenCalledTimes(1);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
