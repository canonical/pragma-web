import { describe, expect, it } from "vitest";
import createRequestNavigation from "./createRequestNavigation.js";

describe("createRequestNavigation", () => {
  it.fails("reads the request's parameters, repeated ones intact", () => {
    const navigation = createRequestNavigation({
      url: "https://example.com/machines?status=failed&status=cancelled",
    });
    expect(navigation.read().getAll("status")).toEqual(["failed", "cancelled"]);
  });

  it.fails("reads a URL instance and a path alike", () => {
    expect(
      createRequestNavigation({
        url: new URL("https://example.com/machines?q=yak"),
      })
        .read()
        .get("q"),
    ).toBe("yak");
    expect(
      createRequestNavigation({ url: "/machines?q=yak" }).read().get("q"),
    ).toBe("yak");
  });

  it.fails("hands out fresh parameters that do not alias its own", () => {
    const navigation = createRequestNavigation({ url: "/machines?q=yak" });
    navigation.read().set("q", "alder");
    expect(navigation.read().get("q")).toBe("yak");
  });

  it.fails("request navigation spells hrefs and refuses to navigate", () => {
    const navigation = createRequestNavigation({
      url: "https://example.com/machines?q=yak#list",
    });
    expect(navigation.spellHref?.(new URLSearchParams("status=failed"))).toBe(
      "/machines?status=failed",
    );
    expect(navigation.spellHref?.(new URLSearchParams())).toBe("/machines");
    expect(() =>
      navigation.navigate(new URLSearchParams("status=failed"), {
        history: "push",
      }),
    ).toThrow("a server render never navigates");
  });

  it.fails("never notifies a subscriber", () => {
    const navigation = createRequestNavigation({ url: "/machines" });
    let notifications = 0;
    const unsubscribe = navigation.subscribe(() => {
      notifications += 1;
    });
    unsubscribe();
    expect(notifications).toBe(0);
  });
});
