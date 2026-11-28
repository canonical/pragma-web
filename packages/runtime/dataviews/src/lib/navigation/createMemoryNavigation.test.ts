import { describe, expect, it } from "vitest";
import createMemoryNavigation from "./createMemoryNavigation.js";

describe("createMemoryNavigation", () => {
  it.fails("reads the initial parameters as a fresh URLSearchParams", () => {
    const navigation = createMemoryNavigation({
      params: "status=failed&status=cancelled",
    });
    expect(navigation.read().getAll("status")).toEqual(["failed", "cancelled"]);
  });

  it.fails("starts on no parameters", () => {
    expect(createMemoryNavigation().read().toString()).toBe("");
  });

  it.fails("preserves repeated parameters through navigate and read", () => {
    const navigation = createMemoryNavigation();
    const next = new URLSearchParams();
    next.append("status", "failed");
    next.append("status", "cancelled");
    next.append("sort", "updated__desc");
    navigation.navigate(next, { history: "push" });
    expect(navigation.read().getAll("status")).toEqual(["failed", "cancelled"]);
    expect(navigation.read().get("sort")).toBe("updated__desc");
  });

  it.fails("hands out fresh parameters that do not alias its own", () => {
    const navigation = createMemoryNavigation({ params: "status=failed" });
    navigation.read().set("status", "cancelled");
    expect(navigation.read().getAll("status")).toEqual(["failed"]);
  });

  it.fails("notifies subscribers on navigate and stops after unsubscribe", () => {
    const navigation = createMemoryNavigation();
    let notifications = 0;
    const unsubscribe = navigation.subscribe(() => {
      notifications += 1;
    });
    navigation.navigate(new URLSearchParams("status=failed"), {
      history: "push",
    });
    expect(notifications).toBe(1);
    unsubscribe();
    navigation.navigate(new URLSearchParams("status=cancelled"), {
      history: "push",
    });
    expect(notifications).toBe(1);
  });

  it.fails("propagates a throwing listener to the caller", () => {
    const navigation = createMemoryNavigation();
    navigation.subscribe(() => {
      throw new Error("listener exploded");
    });
    expect(() =>
      navigation.navigate(new URLSearchParams("status=failed"), {
        history: "replace",
      }),
    ).toThrow("listener exploded");
    expect(navigation.read().get("status")).toBe("failed");
  });

  it.fails("the memory adapter steps back and forward through its stack", () => {
    const navigation = createMemoryNavigation({ params: "q=yak" });
    const heard: string[] = [];
    navigation.subscribe(() => {
      heard.push(navigation.read().toString());
    });
    navigation.navigate(new URLSearchParams("status=failed"), {
      history: "push",
    });
    navigation.navigate(new URLSearchParams("status=cancelled"), {
      history: "push",
    });
    expect(navigation.back()).toBe(true);
    expect(navigation.back()).toBe(true);
    expect(navigation.back()).toBe(false);
    expect(navigation.read().toString()).toBe("q=yak");
    expect(navigation.forward()).toBe(true);
    expect(navigation.forward()).toBe(true);
    expect(navigation.forward()).toBe(false);
    expect(heard).toEqual([
      "status=failed",
      "status=cancelled",
      "status=failed",
      "q=yak",
      "status=failed",
      "status=cancelled",
    ]);
  });

  it.fails("respells the current entry on a replace", () => {
    const navigation = createMemoryNavigation();
    navigation.navigate(new URLSearchParams("status=failed"), {
      history: "push",
    });
    navigation.navigate(new URLSearchParams("status=cancelled"), {
      history: "replace",
    });
    navigation.back();
    expect(navigation.read().toString()).toBe("");
    navigation.forward();
    expect(navigation.read().toString()).toBe("status=cancelled");
  });

  it.fails("drops the entries ahead of it on a push after Back", () => {
    const navigation = createMemoryNavigation();
    navigation.navigate(new URLSearchParams("status=failed"), {
      history: "push",
    });
    navigation.back();
    navigation.navigate(new URLSearchParams("q=yak"), { history: "push" });
    expect(navigation.forward()).toBe(false);
    navigation.back();
    expect(navigation.read().toString()).toBe("");
  });

  it.fails("memory navigation spells no href", () => {
    expect(Object.hasOwn(createMemoryNavigation(), "spellHref")).toBe(false);
  });
});
