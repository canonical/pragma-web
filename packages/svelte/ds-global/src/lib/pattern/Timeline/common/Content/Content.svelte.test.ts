import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { conditionalEventItems, eventItems } from "../../test.fixtures.svelte";
import Component from "./Content.svelte";

describe("Timeline.Content", () => {
  it("renders its events", async () => {
    const page = await render(Component, { children: eventItems });
    await expect.element(page.getByText("Event 1")).toBeInTheDocument();
    await expect.element(page.getByText("Event 2")).toBeInTheDocument();
  });

  it("applies the ds timeline-content class and a custom class", async () => {
    const page = await render(Component, {
      children: eventItems,
      class: "custom",
      "data-testid": "content",
    });
    await expect
      .element(page.getByTestId("content"))
      .toHaveClass("ds", "timeline-content", "custom");
  });

  it("accepts conditional events", async () => {
    const page = await render(Component, { children: conditionalEventItems });
    await expect.element(page.getByText("Event 1")).toBeInTheDocument();
    await expect.element(page.getByText("Event 2")).not.toBeInTheDocument();
  });
});
