import { ContextProvider } from "@lit/context";
import { LitElementRenderer, render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html, LitElement, type TemplateResult } from "lit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createItems, items, otherItems } from "../src/lab/lab.js";
import { DataViewsController } from "../src/lib/context/RootConsumer.js";
import rootContext from "../src/lib/context/rootContext.js";
import connectDataViews from "../src/lib/server.js";

const draw = (value: TemplateResult, info = {}): string =>
  collectResultSync(render(value, info)).replaceAll(/<!--.*?-->/g, "");

let connected = 0;
const define = (name: string, element: typeof LitElement) =>
  customElements.define(name, element);
define(
  "app-layout",
  class extends LitElement {
    override render() {
      return html`<main><slot></slot></main>`;
    }
  },
);
define(
  "app-reader",
  class extends LitElement {
    private readonly dataViews = new DataViewsController(this, items);
    override render() {
      return html`${this.dataViews.scope?.provider.store.result.state.get().rows.ids.length} rows`;
    }
  },
);
define(
  "app-frame",
  class extends LitElement {
    override render() {
      return html`<app-reader></app-reader>`;
    }
  },
);
define(
  "app-listener",
  class extends LitElement {
    override connectedCallback() {
      connected += 1;
      super.connectedCallback();
      window.addEventListener("resize", () => {});
    }
    override render() {
      return html`<slot></slot>`;
    }
  },
);
define(
  "app-odd-root",
  class extends LitElement {
    protected override createRenderRoot(): HTMLElement {
      return document.querySelector("body") as HTMLElement;
    }
    override render() {
      return html`odd`;
    }
  },
);

define(
  "app-light",
  class extends LitElement {
    protected override createRenderRoot(): HTMLElement {
      return this;
    }
    override render() {
      return html`<app-reader></app-reader>`;
    }
  },
);

describe("context while rendering on the server", () => {
  describe("without connectDataViews()", () => {
    it("reaches no consumer: the part finds no root", () => {
      expect(() =>
        draw(
          html`<ds-data-views .provider=${createItems("a")}><lab-part></lab-part></ds-data-views>`,
        ),
      ).toThrow(/<lab-part> has no provider/);
    });

    it("draws a part given its provider as a property", () => {
      expect(
        draw(html`<lab-part .provider=${createItems("a")}></lab-part>`),
      ).toContain("a1,a2,a3");
    });
  });

  describe("after connectDataViews()", () => {
    beforeEach(() => {
      connectDataViews();
    });
    afterEach(() => {
      LitElementRenderer.renderOptions.length = 0;
    });

    it("reaches a part in the root's light DOM", () => {
      expect(
        draw(
          html`<ds-data-views .provider=${createItems("a")}><lab-part></lab-part></ds-data-views>`,
        ),
      ).toContain("a1,a2,a3");
    });

    it("reaches a part nested in another element's shadow root", () => {
      expect(
        draw(
          html`<ds-data-views .provider=${createItems("a")}><div><lab-wrapper></lab-wrapper></div></ds-data-views>`,
        ),
      ).toContain("a1,a2,a3");
    });

    it("reaches a part through an ordinary layout element", () => {
      expect(
        draw(
          html`<ds-data-views .provider=${createItems("a")}><app-layout><lab-part></lab-part></app-layout></ds-data-views>`,
        ),
      ).toContain("a1,a2,a3");
    });

    it("reaches an application's own element, whatever its tag, there too", () => {
      expect(
        draw(
          html`<ds-data-views .provider=${createItems("a")}><app-layout><app-reader></app-reader></app-layout><app-frame></app-frame></ds-data-views>`,
        ).match(/3 rows/g),
      ).toHaveLength(2);
    });

    it("runs no connectedCallback, which may need a browser", () => {
      expect(
        draw(
          html`<ds-data-views .provider=${createItems("a")}><app-listener><app-reader></app-reader></app-listener></ds-data-views>`,
        ),
      ).toContain("3 rows");
      expect(connected).toBe(0);
    });

    it("leaves alone an element whose own render root needs a browser", () => {
      expect(draw(html`<app-odd-root></app-odd-root>`)).toContain("odd");
    });

    it("reaches the children of an element that draws itself in light DOM", () => {
      expect(
        draw(
          html`<ds-data-views .provider=${createItems("a")}><app-light></app-light></ds-data-views>`,
        ),
      ).toContain("3 rows");
    });

    it("comes before an application's option that answers for every element", () => {
      LitElementRenderer.renderOptions.length = 0;
      LitElementRenderer.renderOptions.push(() => ({}));
      connectDataViews();
      connectDataViews();
      expect(LitElementRenderer.renderOptions).toHaveLength(2);
      expect(
        draw(
          html`<ds-data-views .provider=${createItems("a")}><app-layout><lab-part></lab-part></app-layout></ds-data-views>`,
        ),
      ).toContain("a1,a2,a3");
    });

    it("gives a part the nearest of two nested roots", () => {
      const page = draw(
        html`<ds-data-views .provider=${createItems("a")}><ds-data-views .provider=${createItems("b")}><lab-part></lab-part></ds-data-views><lab-part></lab-part></ds-data-views>`,
      );
      expect(page.match(/[ab]1,[ab]2,[ab]3/g)).toEqual([
        "b1,b2,b3",
        "a1,a2,a3",
      ]);
    });

    it("throws for a part outside any root", () => {
      expect(() => draw(html`<lab-part></lab-part>`)).toThrow(
        /<lab-part> has no provider/,
      );
    });

    it("throws for an element typed by another collection", () => {
      expect(() =>
        draw(
          html`<ds-data-views .provider=${createItems("a", otherItems)}><lab-typed></lab-typed></ds-data-views>`,
        ),
      ).toThrow(/not the one the enclosing <ds-data-views>'s provider/);
    });

    it("keeps two requests rendered in turns apart", () => {
      const chunks = (prefix: string) =>
        render(
          html`<ds-data-views .provider=${createItems(prefix)}><p></p><app-layout><lab-part></lab-part></app-layout></ds-data-views>`,
        )[Symbol.iterator]();
      const requests = [chunks("a"), chunks("b")] as const;
      const pages = ["", ""];
      let open = true;
      while (open) {
        const steps = requests.map((request) => request.next());
        steps.forEach((step, at) => {
          pages[at] += step.done ? "" : String(step.value);
        });
        open = steps.some((step) => !step.done);
      }
      expect(pages[0]).toContain("a1,a2,a3");
      expect(pages[0]).not.toContain("b1");
      expect(pages[1]).toContain("b1,b2,b3");
    });

    it("executes no request: the root observes nothing on the server", () => {
      const executed = vi.fn(() => () => {});
      draw(
        html`<ds-data-views .provider=${createItems("a", items, executed)}><lab-part></lab-part></ds-data-views>`,
      );
      expect(executed).not.toHaveBeenCalled();
    });
  });

  describe("the ways turned down", () => {
    type ServerRoot = HTMLElement & { constructor: new () => HTMLElement };
    const { litServerRoot } = globalThis as unknown as {
      litServerRoot: ServerRoot;
    };
    const provideOn = (host: HTMLElement, prefix: string) =>
      new ContextProvider(host as never, {
        context: rootContext,
        initialValue: { provider: createItems(prefix) } as never,
      });

    beforeEach(() => {
      connectDataViews();
    });
    afterEach(() => {
      LitElementRenderer.renderOptions.length = 0;
    });

    it("litServerRoot is one for the process: a request reads another's", () => {
      const providers = [
        provideOn(litServerRoot, "a"),
        provideOn(litServerRoot, "b"),
      ];
      const requestA = draw(html`<lab-part></lab-part>`);
      for (const { onContextRequest, onProviderRequest } of providers) {
        litServerRoot.removeEventListener("context-request", onContextRequest);
        litServerRoot.removeEventListener(
          "context-provider",
          onProviderRequest as EventListener,
        );
      }
      expect(requestA).toContain("b1,b2,b3");
    });

    // render-value.js:437 of ssr 4.1.0 makes the given target its own parent.
    it("a root of the request's own in eventTargetStack never returns", () => {
      const own = new litServerRoot.constructor();
      provideOn(own, "a");
      expect(() =>
        draw(html`<lab-part></lab-part>`, { eventTargetStack: [own] }),
      ).toThrow(RangeError);
    });
  });
});
