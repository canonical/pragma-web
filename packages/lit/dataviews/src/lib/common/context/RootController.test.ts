import { html, LitElement } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "../../elements/DataViews/index.js";
import RootController from "./RootController.js";

/** An element that shows which provider its nearest root shares. */
class Asking extends LitElement {
  readonly root = new RootController(this);

  protected override render() {
    return html`${this.root.value === undefined ? "waiting" : "answered"}`;
  }
}
customElements.define("test-root-asking", Asking);

const read = (page: ParentNode): Asking => {
  const element = page.querySelector<Asking>("test-root-asking");
  if (element === null) throw new Error("expected the asking element");
  return element;
};

describe("RootController", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("answers with what the nearest root shares, the inner one's inside two", () => {
    const outer = createStoryProvider();
    const inner = createStoryProvider();

    const page = drawPage(
      html`<ds-data-views .provider=${outer}
        ><ds-data-views .provider=${inner}
          ><test-root-asking></test-root-asking></ds-data-views
      ></ds-data-views>`,
    );

    expect(read(page).root.value?.provider).toBe(inner);
  });

  it("waits in a root that has no provider yet, and is updated as one comes", () => {
    const page = drawPage(
      html`<ds-data-views><test-root-asking></test-root-asking></ds-data-views>`,
    );
    const element = read(page);
    expect(element.root.value).toBeUndefined();

    const root = page.querySelector("ds-data-views");
    if (root === null) throw new Error("expected the root");
    const provider = createStoryProvider();
    root.provider = provider;
    flushUpdates(page);

    expect(element.root.value?.provider).toBe(provider);
    expect(element.shadowRoot?.textContent).toBe("answered");
  });

  it("forgets the root once it is moved out of every one", () => {
    const page = drawPage(
      html`<ds-data-views .provider=${createStoryProvider()}
        ><test-root-asking></test-root-asking
      ></ds-data-views>`,
    );
    const element = read(page);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    page.append(element);
    flushUpdates(page);

    expect(element.root.value).toBeUndefined();
  });

  it("says once that an element is in no root, after the page has loaded", async () => {
    vi.useFakeTimers();
    const said = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const page = drawPage(html`<test-root-asking></test-root-asking>`);
    expect(said).not.toHaveBeenCalled();
    await vi.runAllTimersAsync();

    expect(said).toHaveBeenCalledTimes(1);
    expect(String(said.mock.calls[0]?.[0])).toContain(
      "<test-root-asking> has no provider",
    );
    expect(read(page).root.value).toBeUndefined();
  });
});
