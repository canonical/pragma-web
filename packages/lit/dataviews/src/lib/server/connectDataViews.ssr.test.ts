import { machineCollection } from "@canonical/dataviews-core/testing";
import { LitElementRenderer, render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html, LitElement, type TemplateResult } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider } from "../../../testing/index.js";
import DataViewsController from "../controllers/DataViewsController.js";
import "../elements/DataViews/index.js";
import connectDataViews from "./connectDataViews.js";

connectDataViews();

let connected = 0;

/** An application's own element: it writes the page size its root holds. */
class PageSize extends LitElement {
  private readonly dataViews = new DataViewsController(this, machineCollection);

  override connectedCallback(): void {
    connected += 1;
    super.connectedCallback();
  }

  protected override render() {
    const size = this.dataViews.scope?.store.query.state.get().window.size;
    return html`<output>size ${size}</output>`;
  }
}
customElements.define("test-page-size", PageSize);

/** A plain layout of the application's: it draws a slot, and reads no root. */
class Layout extends LitElement {
  protected override render() {
    return html`<section><slot></slot></section>`;
  }
}
customElements.define("test-layout", Layout);

/** An element that draws another in its own shadow root. */
class Nesting extends LitElement {
  protected override render() {
    return html`<test-page-size></test-page-size>`;
  }
}
customElements.define("test-nesting", Nesting);

const draw = (page: TemplateResult): string => collectResultSync(render(page));

const five = () => createStoryProvider({ query: "page=1&size=5" });
const ten = () => createStoryProvider({ query: "page=1&size=10" });

describe("connectDataViews", () => {
  it("lets an application's element find its root in the root's own content", () => {
    expect(
      draw(
        html`<ds-data-views .provider=${five()}
          ><test-page-size></test-page-size
        ></ds-data-views>`,
      ),
    ).toContain("size <!--lit-part-->5");
  });

  it("reaches the root through a plain layout, and from a nested shadow root", () => {
    const markup = draw(
      html`<ds-data-views .provider=${five()}
        ><test-layout><test-page-size></test-page-size></test-layout
        ><test-nesting></test-nesting
      ></ds-data-views>`,
    );

    expect(markup.match(/size <!--lit-part-->5/g)).toHaveLength(2);
  });

  it("answers with the nearest of two roots", () => {
    const markup = draw(
      html`<ds-data-views .provider=${five()}
        ><test-page-size></test-page-size
        ><ds-data-views .provider=${ten()}
          ><test-page-size></test-page-size
        ></ds-data-views
      ></ds-data-views>`,
    );

    expect(markup).toContain("size <!--lit-part-->5");
    expect(markup).toContain("size <!--lit-part-->10");
  });

  it("keeps two renders stepped in turns each on its own provider", () => {
    const first = render(
      html`<ds-data-views .provider=${five()}
        ><test-page-size></test-page-size
      ></ds-data-views>`,
    )[Symbol.iterator]();
    const second = render(
      html`<ds-data-views .provider=${ten()}
        ><test-page-size></test-page-size
      ></ds-data-views>`,
    )[Symbol.iterator]();
    const texts = ["", ""];

    for (let done = 0; done < 2; ) {
      done = 0;
      for (const [at, pages] of [first, second].entries()) {
        const step = pages.next();
        if (step.done === true) {
          done += 1;
        } else {
          texts[at] += collectResultSync([step.value]);
        }
      }
    }

    expect(texts[0]).toContain("size <!--lit-part-->5");
    expect(texts[1]).toContain("size <!--lit-part-->10");
  });

  it("connects no element", () => {
    connected = 0;

    draw(
      html`<ds-data-views .provider=${five()}
        ><test-page-size></test-page-size
      ></ds-data-views>`,
    );

    expect(connected).toBe(0);
  });

  it("does nothing when called again", () => {
    const before = LitElementRenderer.renderOptions.length;

    connectDataViews();

    expect(LitElementRenderer.renderOptions).toHaveLength(before);
  });

  it("leaves an element outside every root to throw: no root comes later", () => {
    expect(() => draw(html`<test-page-size></test-page-size>`)).toThrow(
      "<test-page-size> has no provider: it is in no <ds-data-views> and was given none.",
    );
  });
});
