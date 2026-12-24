import { attachMarkup } from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import { drawPage, flushUpdates } from "../../../../testing/index.js";
import ServerDrawnElement from "./ServerDrawnElement.js";

/** An element that records what ran each of its drawings. */
class Drawn extends ServerDrawnElement {
  readonly drawings: boolean[] = [];

  // Plain text: a server writes it with no mark of a template's.
  protected override render(): string {
    this.drawings.push(this.scripted);
    return "drawn";
  }
}
customElements.define("test-server-drawn", Drawn);

describe("ServerDrawnElement", () => {
  it("is run by scripts from its first drawing where no server drew it", () => {
    const page = drawPage(html`<test-server-drawn></test-server-drawn>`);

    expect(page.querySelector<Drawn>("test-server-drawn")?.drawings).toEqual([
      true,
    ]);
  });

  it("draws once as the server did over a server's shadow root, then by scripts", () => {
    const page = attachMarkup(
      `<test-server-drawn><template shadowroot="open" shadowrootmode="open"><!--lit-part-->drawn<!--/lit-part--></template></test-server-drawn>`,
    );

    flushUpdates(page);

    expect(page.querySelector<Drawn>("test-server-drawn")?.drawings).toEqual([
      false,
      true,
    ]);
    page.remove();
  });
});
