// @vitest-environment jsdom
import { installPopoverStandIn } from "@canonical/dataviews-core/testing";
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it } from "vitest";
import { createFixtureProvider, QueryPage } from "../../../testing/index.js";

describe("a press on a suggestion keeps the focus", () => {
  it("stops the press from moving the focus off the bar's entry", () => {
    const uninstall = installPopoverStandIn();
    const page = mount(QueryPage, {
      target: document.body,
      props: { provider: createFixtureProvider() },
    });
    flushSync();
    document
      .querySelector<HTMLElement>(
        ".ds.data-views-query-bar .ds.query-input-entry",
      )
      ?.focus();
    flushSync();
    const suggestion = document.querySelector(
      '.ds.query-input-suggestions [role="option"]',
    );
    if (suggestion === null) throw new Error("the entry suggests nothing");
    const press = new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
    });

    suggestion.dispatchEvent(press);

    // A browser moves the focus as what a press does unless it is stopped.
    expect(press.defaultPrevented).toBe(true);
    unmount(page);
    uninstall();
  });
});
