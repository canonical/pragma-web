import { html } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import type DataViews from "./DataViews.js";
import "./index.js";

const read = (page: ParentNode): DataViews => {
  const root = page.querySelector("ds-data-views");
  if (root === null) throw new Error("expected the root");
  return root;
};

describe("ds-data-views", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("draws its content, and one polite live region that is there before it speaks", () => {
    const page = drawPage(
      html`<ds-data-views .provider=${createStoryProvider()}
        ><p>Machines</p></ds-data-views
      >`,
    );
    const root = read(page);
    const region = root.shadowRoot?.querySelector("[aria-live]");

    expect(root.shadowRoot?.querySelector("slot")).not.toBeNull();
    expect(root.querySelector("p")?.assignedSlot).not.toBeNull();
    expect(region?.getAttribute("aria-live")).toBe("polite");
    expect(region?.className).toBe("ds data-views-announcer");
    expect(region?.children).toHaveLength(0);
    expect(root.hasAttribute("class")).toBe(false);
  });

  it("draws without a provider, and its parts wait", () => {
    const root = read(drawPage(html`<ds-data-views></ds-data-views>`));

    expect(root.provider).toBeUndefined();
    expect(root.shadowRoot?.querySelector("slot")).not.toBeNull();
  });

  it("throws as it draws over what createDataViewsProvider did not make", () => {
    const { store } = createStoryProvider();

    expect(() =>
      drawPage(html`<ds-data-views .provider=${{ store }}></ds-data-views>`),
    ).toThrow(
      "<ds-data-views> requires a provider created by createDataViewsProvider",
    );
  });

  it("observes its provider once it has drawn, and stops as it leaves the page", () => {
    const provider = createStoryProvider();
    const stop = vi.fn();
    const observe = vi.spyOn(provider, "observe").mockReturnValue(stop);

    const page = drawPage(
      html`<ds-data-views .provider=${provider}></ds-data-views>`,
    );
    expect(observe).toHaveBeenCalledTimes(1);

    read(page).remove();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("says nothing of a change the application made itself", async () => {
    vi.useFakeTimers();
    const page = drawPage(
      html`<ds-data-views .provider=${createStoryProvider()}></ds-data-views>`,
    );
    const root = read(page);

    root.provider?.store.query.setSort([{ field: "name", direction: "asc" }]);
    await vi.advanceTimersByTimeAsync(100);
    flushUpdates(page);

    // Only what a part did is announced: this was no part's doing.
    expect(
      root.shadowRoot?.querySelector("[aria-live]")?.children,
    ).toHaveLength(0);
  });
});
