import { beforeEach, describe, expect, it, vi } from "vitest";
import { ChainingManager } from "./ChainingManager.js";

describe("ChainingManager", () => {
  let chainingManager: ChainingManager;
  beforeEach(() => {
    chainingManager = new ChainingManager();
  });

  it("initializes with chaining disabled", () => {
    expect(chainingManager.chaining).toBe(false);
  });

  it("keeps chaining active while a tooltip has ownership", () => {
    const release = chainingManager.acquire({ onOwnershipStolen: vi.fn() });
    expect(chainingManager.chaining).toBe(true);
    release();
    expect(chainingManager.chaining).toBe(false);
  });

  it("notifies the current owner when another tooltip steals ownership", () => {
    const first = { onOwnershipStolen: vi.fn() };
    const second = { onOwnershipStolen: vi.fn() };

    chainingManager.acquire(first);
    expect(first.onOwnershipStolen).not.toHaveBeenCalled();

    chainingManager.acquire(second);
    expect(first.onOwnershipStolen).toHaveBeenCalledOnce();
    expect(second.onOwnershipStolen).not.toHaveBeenCalled();
  });

  it("does not notify the owner when it releases ownership itself", () => {
    const owner = { onOwnershipStolen: vi.fn() };

    chainingManager.acquire(owner)();

    expect(chainingManager.chaining).toBe(false);
    expect(owner.onOwnershipStolen).not.toHaveBeenCalled();
  });

  it("ignores repeated calls to release", () => {
    const releaseFirst = chainingManager.acquire({
      onOwnershipStolen: vi.fn(),
    });
    const releaseSecond = chainingManager.acquire({
      onOwnershipStolen: vi.fn(),
    });

    releaseFirst();
    releaseFirst();
    expect(chainingManager.chaining).toBe(true);

    releaseSecond();
    releaseSecond();
    releaseSecond();
    expect(chainingManager.chaining).toBe(false);
  });
});
