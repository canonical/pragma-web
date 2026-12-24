import { describe, expect, it, vi } from "vitest";
import createTakeOver from "./createTakeOver.js";

describe("createTakeOver", () => {
  it("runs at once what waits while no drawing is held", () => {
    const run = vi.fn();

    createTakeOver().wait(run);

    expect(run).toHaveBeenCalledTimes(1);
  });

  it("keeps what waits until the last drawing held is let go, once", () => {
    const takeOver = createTakeOver();
    const run = vi.fn();
    const first = takeOver.hold();
    const second = takeOver.hold();

    takeOver.wait(run);
    first();
    first();
    expect(run).not.toHaveBeenCalled();
    second();

    expect(run).toHaveBeenCalledTimes(1);
  });

  it("never runs a wait that was given up", () => {
    const takeOver = createTakeOver();
    const run = vi.fn();
    const letGo = takeOver.hold();

    takeOver.wait(run)();
    letGo();

    expect(run).not.toHaveBeenCalled();
  });
});
