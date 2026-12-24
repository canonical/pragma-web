import { html, type TemplateResult } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "../../elements/DataViews/index.js";
import PartElement from "./PartElement.js";

/** A part that shows the provider it draws from, and whose words it speaks. */
class Showing extends PartElement {
  get drawsFrom() {
    return this.scope?.provider;
  }

  get words() {
    return this.scope?.messages.pagination;
  }

  get isScripted() {
    return this.scripted;
  }

  protected override render(): TemplateResult {
    return html`<div class="ds showing">${this.words ?? ""}</div>`;
  }
}
customElements.define("test-showing-part", Showing);

const read = (page: ParentNode): Showing => {
  const part = page.querySelector<Showing>("test-showing-part");
  if (part === null) throw new Error("expected the part");
  return part;
};

describe("PartElement", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws from the root around it, in the root's words", () => {
    const provider = createStoryProvider();
    const page = drawPage(
      html`<ds-data-views
        .provider=${provider}
        .messages=${{ pagination: "Pages" }}
        ><test-showing-part></test-showing-part
      ></ds-data-views>`,
    );

    expect(read(page).drawsFrom).toBe(provider);
    expect(read(page).shadowRoot?.textContent).toBe("Pages");
  });

  it("draws from its own provider, which wins over the root's, in its own words", () => {
    const own = createStoryProvider();
    const page = drawPage(
      html`<ds-data-views
        .provider=${createStoryProvider()}
        .messages=${{ pagination: "Pages" }}
        ><test-showing-part
          .provider=${own}
          .messages=${{ pagination: "Leaves" }}
        ></test-showing-part
      ></ds-data-views>`,
    );

    expect(read(page).drawsFrom).toBe(own);
    expect(read(page).shadowRoot?.textContent).toBe("Leaves");
  });

  it("reads the root again once its provider is set to undefined", () => {
    const rooted = createStoryProvider();
    const page = drawPage(
      html`<ds-data-views .provider=${rooted}
        ><test-showing-part .provider=${createStoryProvider()}></test-showing-part
      ></ds-data-views>`,
    );
    const part = read(page);

    part.provider = undefined;
    flushUpdates(page);

    expect(part.drawsFrom).toBe(rooted);
  });

  it("waits with neither, drawing nothing, and draws once a provider arrives", () => {
    const page = drawPage(html`<test-showing-part></test-showing-part>`);
    const part = read(page);
    expect(part.shadowRoot?.querySelector(".showing")).toBeNull();

    part.provider = createStoryProvider();
    flushUpdates(page);

    expect(part.shadowRoot?.textContent).toBe("Pagination");
  });

  it("throws as it draws over what createDataViewsProvider did not make", () => {
    const provider = createStoryProvider();

    expect(() =>
      drawPage(
        html`<test-showing-part
          .provider=${{ store: provider.store }}
        ></test-showing-part>`,
      ),
    ).toThrow(
      "<test-showing-part> requires a provider created by createDataViewsProvider",
    );
  });

  it("ignores words given without a provider, and says so once", () => {
    const said = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const page = drawPage(
      html`<ds-data-views .provider=${createStoryProvider()}
        ><test-showing-part
          .messages=${{ pagination: "Leaves" }}
        ></test-showing-part
      ></ds-data-views>`,
    );

    read(page).requestUpdate();
    flushUpdates(page);

    expect(read(page).shadowRoot?.textContent).toBe("Pagination");
    expect(said).toHaveBeenCalledTimes(1);
  });

  it("observes its own provider only once it has drawn, and stops as it leaves", () => {
    const provider = createStoryProvider();
    const observe = vi.spyOn(provider, "observe");
    const part = new Showing();
    part.provider = provider;

    document.body.append(part);
    expect(observe).not.toHaveBeenCalled();
    part.performUpdate();
    expect(observe).toHaveBeenCalledTimes(1);

    const stop = vi.fn();
    observe.mockReturnValue(stop);
    part.remove();
    document.body.append(part);
    flushUpdates(document.body);
    part.remove();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("is run by scripts from its first drawing where no server drew it", () => {
    const page = drawPage(
      html`<test-showing-part .provider=${createStoryProvider()}></test-showing-part>`,
    );

    expect(read(page).isScripted).toBe(true);
  });
});
