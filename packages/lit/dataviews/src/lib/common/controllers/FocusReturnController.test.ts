import { html, LitElement, nothing } from "lit";
import { describe, expect, it } from "vitest";
import { drawPage, flushUpdates } from "../../../../testing/index.js";
import FocusReturnController from "./FocusReturnController.js";

/** A host whose part comes and goes, with a button in it and a slot. */
class Leaving extends LitElement {
  shown = true;

  constructor() {
    super();
    new FocusReturnController(this, () =>
      this.renderRoot.querySelector("section"),
    );
  }

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    return this.shown
      ? html`<section><button>inside</button><slot></slot></section>`
      : nothing;
  }
}
customElements.define("test-leaving-part", Leaving);

/** Two controls in one shadow root, as a table's checkboxes are. */
class Neighbours extends LitElement {
  protected override render() {
    return html`<button id="first">first</button
      ><button id="second">second</button>`;
  }
}
customElements.define("test-neighbour-controls", Neighbours);

const draw = () => {
  const page = drawPage(
    html`<button id="before">before</button
      ><test-neighbour-controls></test-neighbour-controls
      ><test-leaving-part><button id="slotted">slotted</button></test-leaving-part
      ><button id="other">other</button>`,
  );
  const host = page.querySelector<Leaving>("test-leaving-part");
  if (host === null) throw new Error("expected the host");
  const leave = () => {
    host.shown = false;
    host.requestUpdate();
    flushUpdates(page);
  };
  const focus = (selector: string) =>
    page.querySelector<HTMLElement>(selector)?.focus();
  return { page, host, leave, focus };
};

describe("FocusReturnController", () => {
  it("hands the focus back to where it came from as the part leaves with it", () => {
    const { page, host, leave, focus } = draw();
    focus("#before");
    host.shadowRoot?.querySelector("button")?.focus();

    leave();

    expect(document.activeElement).toBe(page.querySelector("#before"));
  });

  it("hands it back to the last of the controls used in another shadow root", () => {
    const { page, host, leave } = draw();
    const neighbours = page.querySelector("test-neighbour-controls");
    const find = (id: string) =>
      neighbours?.shadowRoot?.querySelector<HTMLElement>(`#${id}`);
    find("first")?.focus();
    find("second")?.focus();
    host.shadowRoot?.querySelector("button")?.focus();

    leave();

    expect(neighbours?.shadowRoot?.activeElement).toBe(find("second"));
  });

  it("counts what stands in the host's slot as inside", () => {
    const { page, leave, focus } = draw();
    focus("#before");
    focus("#slotted");

    leave();

    expect(document.activeElement).toBe(page.querySelector("#before"));
  });

  it("leaves the focus of a reader who went elsewhere", () => {
    const { page, host, leave, focus } = draw();
    focus("#before");
    host.shadowRoot?.querySelector("button")?.focus();
    focus("#other");

    leave();

    expect(document.activeElement).toBe(page.querySelector("#other"));
  });
});
