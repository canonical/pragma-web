import { describe, expect, it } from "vitest";
import createIconRegistry from "./createIconRegistry.svelte.js";

describe("createIconRegistry", () => {
  it("makes the first registered instance of an icon its leader", () => {
    const registry = createIconRegistry();
    const first = Symbol("first");
    const second = Symbol("second");
    registry.register("user", first);
    registry.register("user", second);
    expect(registry.isLeader("user", first)).toBe(true);
    expect(registry.isLeader("user", second)).toBe(false);
  });

  it("promotes the next instance when the leader unregisters", () => {
    const registry = createIconRegistry();
    const first = Symbol("first");
    const second = Symbol("second");
    registry.register("user", first);
    registry.register("user", second);
    registry.unregister("user", first);
    expect(registry.isLeader("user", second)).toBe(true);
  });

  it("keeps a leader per icon", () => {
    const registry = createIconRegistry();
    const user = Symbol("user");
    const search = Symbol("search");
    registry.register("user", user);
    registry.register("search", search);
    expect(registry.isLeader("search", search)).toBe(true);
    expect(registry.isLeader("search", user)).toBe(false);
  });

  it("ignores an instance registered twice", () => {
    const registry = createIconRegistry();
    const first = Symbol("first");
    registry.register("user", first);
    registry.register("user", first);
    registry.unregister("user", first);
    expect(registry.isLeader("user", first)).toBe(false);
  });

  it("ignores unregistering an unknown icon", () => {
    const registry = createIconRegistry();
    expect(() => registry.unregister("user", Symbol("none"))).not.toThrow();
    expect(registry.isLeader("user", Symbol("none"))).toBe(false);
  });
});
