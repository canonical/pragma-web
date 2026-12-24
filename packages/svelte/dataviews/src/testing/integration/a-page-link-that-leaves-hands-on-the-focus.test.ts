// @vitest-environment jsdom
import { createAddressedNavigation } from "@canonical/dataviews-core/testing";
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { createFixtureProvider, MachinesPage } from "../../../testing/index.js";

/**
 * Report the loss of focus as a browser does while it removes the element
 * holding it: jsdom removes in silence, Chromium sends `focusout` first.
 */
const reportFocusLossOnRemoval = (element: HTMLElement): void => {
  element.remove = () => {
    element.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    Element.prototype.remove.call(element);
  };
};

describe("a page link that leaves hands on the focus", () => {
  it("focuses the page select when the last page takes the focused link away", async () => {
    const page = mount(MachinesPage, {
      target: document.body,
      props: { provider: createFixtureProvider(createAddressedNavigation()) },
    });
    const find = <T extends Element>(selector: string) =>
      document.querySelector<T>(`.data-table-pagination-bar ${selector}`);
    const last = await vi.waitFor(() => {
      flushSync();
      const link = find<HTMLAnchorElement>("a.last");
      if (link === null) throw new Error("no link to the last page yet");
      return link;
    });
    last.focus();
    expect(document.activeElement).toBe(last);
    reportFocusLossOnRemoval(last);

    last.click();
    await vi.waitFor(() => {
      flushSync();
      expect(find("button.last")).toHaveProperty("disabled", true);
    });

    expect(last.isConnected).toBe(false);
    expect(document.activeElement).toBe(find(".paging select"));
    unmount(page);
  });

  it("leaves the focus alone once it left a link that stays", async () => {
    const provider = createFixtureProvider(createAddressedNavigation());
    const page = mount(MachinesPage, {
      target: document.body,
      props: { provider },
    });
    const find = <T extends Element>(selector: string) =>
      document.querySelector<T>(`.data-table-pagination-bar ${selector}`);
    const last = await vi.waitFor(() => {
      flushSync();
      const link = find<HTMLAnchorElement>("a.last");
      if (link === null) throw new Error("no link to the last page yet");
      return link;
    });
    last.focus();
    // The focus goes to nothing, as on a click beside the bar.
    last.blur();
    expect(document.activeElement).toBe(document.body);
    // The page moves in a later task, not under the click.
    await Promise.resolve();

    provider.store.query.navigateWindow({ page: 3, cursor: null });
    await vi.waitFor(() => {
      flushSync();
      expect(find("button.last")).toHaveProperty("disabled", true);
    });

    expect(document.activeElement).toBe(document.body);
    unmount(page);
  });
});
