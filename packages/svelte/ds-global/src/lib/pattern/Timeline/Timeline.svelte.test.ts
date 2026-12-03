import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import Component from "./Timeline.svelte";
import { singleEvent, twoEvents } from "./test.fixtures.svelte";

describe("Timeline", () => {
  it("renders children", async () => {
    const page = await render(Component, { children: twoEvents });
    await expect.element(page.getByText("Event 1")).toBeInTheDocument();
    await expect.element(page.getByText("Event 2")).toBeInTheDocument();
  });

  it("applies the ds timeline class", async () => {
    const page = await render(Component, {
      children: singleEvent,
      "data-testid": "timeline",
    });
    await expect
      .element(page.getByTestId("timeline"))
      .toHaveClass("ds", "timeline");
  });

  it("applies a custom class", async () => {
    const page = await render(Component, {
      children: singleEvent,
      class: "custom",
      "data-testid": "timeline",
    });
    await expect
      .element(page.getByTestId("timeline"))
      .toHaveClass("ds", "timeline", "custom");
  });
});
