import { describe, expect, it } from "vitest";
import createAddressedNavigation from "./createAddressedNavigation.js";

describe("createAddressedNavigation", () => {
  it("keeps its query in memory and spells hrefs at /machines", () => {
    const navigation = createAddressedNavigation();
    navigation.navigate(new URLSearchParams("page=2"), {
      history: "push",
      keepsQuery: false,
    });
    expect(navigation.read().toString()).toBe("page=2");
    expect(navigation.spellHref?.(new URLSearchParams("page=3"))).toBe(
      "/machines?page=3",
    );
    expect(navigation.spellHref?.(new URLSearchParams())).toBe("/machines");
  });
});
