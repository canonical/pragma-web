import { html, type TemplateResult } from "lit";
import { describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "../../elements/DataViews/index.js";
import RootedElement from "./RootedElement.js";

/** A part that shows the provider it draws from, and whose words it speaks. */
class Rooted extends RootedElement {
  get drawsFrom() {
    return this.scope?.provider;
  }

  get isScripted() {
    return this.scripted;
  }

  protected override render(): TemplateResult {
    return html`<div class="ds rooted"
      >${this.scope?.messages.search ?? ""}</div
    >`;
  }
}
customElements.define("test-rooted-part", Rooted);

const read = (page: ParentNode): Rooted => {
  const part = page.querySelector<Rooted>("test-rooted-part");
  if (part === null) throw new Error("expected the part");
  return part;
};

describe("RootedElement", () => {
  it("draws from the root around it, in the root's words, run by scripts", () => {
    const provider = createStoryProvider();
    const page = drawPage(
      html`<ds-data-views .provider=${provider} .messages=${{ search: "Find" }}
        ><test-rooted-part></test-rooted-part
      ></ds-data-views>`,
    );

    expect(read(page).drawsFrom).toBe(provider);
    expect(read(page).shadowRoot?.textContent).toBe("Find");
    expect(read(page).isScripted).toBe(true);
  });

  it("takes no provider of its own: outside a root it waits, drawing nothing", () => {
    const page = drawPage(html`<test-rooted-part></test-rooted-part>`);

    expect(read(page)).not.toHaveProperty("provider");
    expect(read(page).shadowRoot?.querySelector(".rooted")).toBeNull();
  });

  it("observes the root's provider once it has drawn, and stops as it leaves", () => {
    const provider = createStoryProvider();
    const stop = vi.fn();
    const page = drawPage(
      html`<ds-data-views .provider=${provider}></ds-data-views>`,
    );
    const observe = vi.spyOn(provider, "observe").mockReturnValue(stop);
    const part = new Rooted();

    page.querySelector("ds-data-views")?.append(part);
    expect(observe).not.toHaveBeenCalled();
    flushUpdates(page);
    expect(observe).toHaveBeenCalledTimes(1);

    part.remove();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
