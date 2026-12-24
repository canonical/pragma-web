import { html, LitElement } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import RowScopesController from "./RowScopesController.js";

class Listing extends LitElement {
  provider = createStoryProvider({ query: "page=1&size=5" });
  fields = ["name"];
  draws = 0;
  readonly rows = new RowScopesController(this);

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    this.draws += 1;
    return html`${this.rows.read(this.provider, this.fields).ids.get().length}`;
  }
}
customElements.define("test-listing-rows", Listing);

const draw = (): { page: HTMLElement; host: Listing } => {
  const page = drawPage(html`<test-listing-rows></test-listing-rows>`);
  const host = page.querySelector<Listing>("test-listing-rows");
  if (host === null) throw new Error("expected the host");
  return { page, host };
};

describe("RowScopesController", () => {
  it("keeps one registry for a provider and its fields, and makes another for other fields", () => {
    const { host } = draw();
    const first = host.rows.read(host.provider, ["name"]);

    expect(host.rows.read(host.provider, ["name"])).toBe(first);
    expect(host.rows.read(host.provider, ["name", "status"])).not.toBe(first);
  });

  it("draws the host again as the rows on the page change", () => {
    const { page, host } = draw();
    const stop = host.provider.observe();
    flushUpdates(page);
    const before = host.draws;

    host.provider.store.query.navigateWindow({ page: 3 });
    flushUpdates(page);

    expect(host.draws).toBeGreaterThan(before);
    expect(host.shadowRoot?.textContent).toBe("2");
    stop();
  });
});
