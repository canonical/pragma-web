import { html } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider, drawPage } from "../../testing/index.js";
import "../lib/elements/DataViewsPagination/index.js";
import readFocus from "./readFocus.js";

describe("readFocus", () => {
  it("finds the focused control inside a shadow root, where the document names only its host", () => {
    const page = drawPage(
      html`<ds-data-views-pagination
        .provider=${createStoryProvider()}
      ></ds-data-views-pagination>`,
    );
    const bar = page.querySelector("ds-data-views-pagination");
    const select = bar?.shadowRoot?.querySelector<HTMLElement>("#page");

    select?.focus();

    expect(document.activeElement).toBe(bar);
    expect(readFocus()).toBe(select);
  });
});
