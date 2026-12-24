import { html } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "./StartOver.js";

describe("docs-start-over", () => {
  it("puts back the state the provider was built with, and then waits in its place", async () => {
    const provider = createStoryProvider({ query: "page=1&size=5" });
    const release = provider.observe();
    const page = drawPage(
      html`<docs-start-over .store=${provider.store}></docs-start-over>`,
    );
    const button = page
      .querySelector("docs-start-over")
      ?.shadowRoot?.querySelector("button");
    expect(button?.getAttribute("aria-disabled")).toBe("true");

    provider.store.query.setSearch("birch");
    await page.querySelector("docs-start-over")?.updateComplete;
    flushUpdates(page);
    expect(button?.getAttribute("aria-disabled")).toBe("false");

    button?.click();
    await page.querySelector("docs-start-over")?.updateComplete;

    expect(provider.store.query.state.get().slice.search).toBeNull();
    expect(button?.getAttribute("aria-disabled")).toBe("true");
    release();
  });
});
