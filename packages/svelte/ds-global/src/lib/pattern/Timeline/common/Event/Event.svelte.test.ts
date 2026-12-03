import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import {
  actorSnippet,
  datetimeSnippet,
  payload,
  payloadText,
} from "../../test.fixtures.svelte";
import Component from "./Event.svelte";

describe("Timeline.Event", () => {
  it("applies the ds timeline-event class and a custom class", async () => {
    const page = await render(Component, {
      children: payload,
      class: "custom",
      "data-testid": "event",
    });
    await expect
      .element(page.getByTestId("event"))
      .toHaveClass("ds", "timeline-event", "custom");
  });

  it("renders the payload", async () => {
    const page = await render(Component, { children: payload });
    await expect.element(page.getByText(payloadText)).toHaveClass("payload");
  });

  it("renders the actor", async () => {
    const page = await render(Component, {
      children: payload,
      actor: "John Doe",
    });
    await expect.element(page.getByText("John Doe")).toHaveClass("actor");
  });

  it("renders the datetime in a time element", async () => {
    const page = await render(Component, {
      children: payload,
      datetime: "2024-01-15",
    });
    const datetimeElement = page.getByText("2024-01-15").element();
    expect(datetimeElement.tagName).toBe("TIME");
  });

  it("renders snippets as the actor and the datetime", async () => {
    const page = await render(Component, {
      children: payload,
      actor: actorSnippet,
      datetime: datetimeSnippet,
    });
    expect(page.getByText("Snippet actor").element().tagName).toBe("STRONG");
    expect(page.getByText("Snippet time").element().parentElement).toHaveClass(
      "datetime",
    );
  });

  it("applies the criticality modifier", async () => {
    const page = await render(Component, {
      children: payload,
      criticality: "warning",
      "data-testid": "event",
    });
    await expect.element(page.getByTestId("event")).toHaveClass("warning");
  });

  it("hides the marker from assistive technology", async () => {
    const page = await render(Component, {
      children: payload,
      "data-testid": "event",
    });
    const markerElement = page
      .getByTestId("event")
      .element()
      .querySelector(".marker");
    expect(markerElement).toHaveAttribute("aria-hidden", "true");
  });

  it("orders the actor, the datetime and the payload", async () => {
    const page = await render(Component, {
      children: payload,
      actor: "Actor",
      datetime: "2024-01-01",
      "data-testid": "event",
    });
    const contentElement = page
      .getByTestId("event")
      .element()
      .querySelector(".content");
    const partElements = Array.from(contentElement?.children ?? []);
    expect(partElements.at(0)).toHaveClass("actor");
    expect(partElements.at(1)).toHaveClass("datetime");
    expect(partElements.at(2)).toHaveClass("payload");
  });
});
