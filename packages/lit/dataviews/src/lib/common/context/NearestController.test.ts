import { ContextProvider, createContext } from "@lit/context";
import { html, LitElement } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { drawPage, flushUpdates } from "../../../../testing/index.js";
import NearestController from "./NearestController.js";

const wordContext = createContext<string | undefined>(Symbol("test-word"));

/** An element that shares a word with what stands inside it. */
class Sharing extends LitElement {
  readonly shared = new ContextProvider(this, {
    context: wordContext,
    initialValue: "first",
  });

  protected override render() {
    return html`<slot></slot>`;
  }
}
customElements.define("test-word-sharing", Sharing);

/** An element that shows the word the nearest sharing element gives. */
class Asking extends LitElement {
  readonly word = new NearestController(this, {
    context: wordContext,
    provider: "test-word-sharing",
    describe: ({ localName }) => `<${localName}> has no word`,
  });

  protected override render() {
    return html`${this.word.value ?? "waiting"}`;
  }
}
customElements.define("test-word-asking", Asking);

describe("NearestController", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("answers with what the nearest element shares under its key, and follows it", () => {
    const page = drawPage(
      html`<test-word-sharing
        ><test-word-asking></test-word-asking
      ></test-word-sharing>`,
    );
    const asking = page.querySelector<Asking>("test-word-asking");
    expect(asking?.shadowRoot?.textContent).toBe("first");

    page.querySelector<Sharing>("test-word-sharing")?.shared.setValue("next");
    flushUpdates(page);

    expect(asking?.shadowRoot?.textContent).toBe("next");
  });

  it("says in its own words, once, that nobody answers", async () => {
    vi.useFakeTimers();
    const said = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const page = drawPage(html`<test-word-asking></test-word-asking>`);
    await vi.runAllTimersAsync();

    expect(said.mock.calls).toEqual([["<test-word-asking> has no word"]]);
    expect(page.querySelector<Asking>("test-word-asking")?.word.value).toBe(
      undefined,
    );
  });
});
