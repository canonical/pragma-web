import { describe, expect, it, vi } from "vitest";
import createIconRegistry from "./createIconRegistry.js";

describe("createIconRegistry", () => {
  it("makes the first claimed instance the leader", () => {
    const registry = createIconRegistry();
    registry.claim("user", "a");
    registry.claim("user", "b");
    expect(registry.isLeader("user", "a")).toBe(true);
    expect(registry.isLeader("user", "b")).toBe(false);
  });

  it("has no leader for an icon nobody claimed", () => {
    expect(createIconRegistry().isLeader("user", "a")).toBe(false);
  });

  it("lets a mounted instance lead before a claimed one", () => {
    const registry = createIconRegistry();
    registry.claim("user", "ghost");
    registry.register("user", "b");
    expect(registry.isLeader("user", "ghost")).toBe(false);
    expect(registry.isLeader("user", "b")).toBe(true);
  });

  it("hands the leadership on when the leader is removed", () => {
    const registry = createIconRegistry();
    registry.register("user", "a");
    registry.register("user", "b");
    registry.unregister("user", "a");
    expect(registry.isLeader("user", "b")).toBe(true);
  });

  it("keeps each icon's leader apart", () => {
    const registry = createIconRegistry();
    registry.register("user", "a");
    registry.register("search", "b");
    expect(registry.isLeader("user", "a")).toBe(true);
    expect(registry.isLeader("search", "b")).toBe(true);
  });

  it("notifies subscribers of registrations until they unsubscribe", () => {
    const registry = createIconRegistry();
    const listener = vi.fn();
    const unsubscribe = registry.subscribe(listener);
    registry.register("user", "a");
    registry.unregister("user", "a");
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    registry.register("user", "a");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("ignores the removal of an unknown instance", () => {
    const registry = createIconRegistry();
    expect(() => registry.unregister("user", "a")).not.toThrow();
  });
});
