import { createMemoryNavigation } from "@canonical/dataviews-core";
import { describe, expect, it } from "vitest";
import { drawPage } from "../../testing/index.js";
import renderLocation from "./renderLocation.js";

describe("renderLocation", () => {
  it("shows the address the location carries, and follows each write", async () => {
    const navigation = createMemoryNavigation({ params: "q=web" });
    const page = drawPage(renderLocation(navigation));
    const output = page.querySelector("output");

    expect(output?.getAttribute("aria-label")).toBe("Location");
    expect(output?.textContent).toBe("/machines?q=web");
    navigation.navigate(new URLSearchParams("q=db"), {
      history: "replace",
      keepsQuery: false,
    });
    await Promise.resolve();

    expect(output?.textContent).toBe("/machines?q=db");
  });
});
