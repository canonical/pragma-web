import { gzipSync } from "node:zlib";
import { ContextConsumer, ContextProvider, createContext } from "@lit/context";
import { LitElementRenderer, render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { css, html, LitElement, type TemplateResult, unsafeCSS } from "lit";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createItems } from "../src/lab/lab.js";

const settings = createContext<{ readonly table: string }>("lab-settings");

/** A table that offers its facts to what its `settings` property draws. */
class LabTable extends LitElement {
  static override properties = {
    settings: { attribute: false },
    name: {},
  };
  declare settings: TemplateResult | undefined;
  declare name: string;
  private readonly facts = new ContextProvider(this, { context: settings });

  protected override willUpdate(): void {
    this.facts.setValue({ table: this.name });
  }
  override render() {
    return html`<table><tr><th>${this.settings}</th></tr></table><slot name="footer"></slot>`;
  }
}
customElements.define("lab-table", LabTable);

class LabMenu extends LitElement {
  private readonly facts = new ContextConsumer(this, {
    context: settings,
    subscribe: true,
  });
  override render() {
    return html`<b>menu of ${this.facts.value?.table}</b>`;
  }
}
customElements.define("lab-menu", LabMenu);

/** As many bytes of CSS as a query chip needs, give or take. */
const sheet = Array.from(
  { length: 40 },
  (_, at) => `.ds.query-chip .part-${at} { padding: var(--spacing-${at}); }`,
).join("\n");
class LabStyled extends LitElement {
  static override styles = css`${unsafeCSS(sheet)}`;
  override render() {
    return html`<div class="ds query-chip">chip</div>`;
  }
}
customElements.define("lab-styled", LabStyled);
class LabStyledBar extends LitElement {
  static override styles = css`${unsafeCSS(sheet)}`;
  override render() {
    return Array.from(
      { length: 20 },
      () => html`<div class="ds query-chip">chip</div>`,
    );
  }
}
customElements.define("lab-styled-bar", LabStyledBar);

const draw = (value: TemplateResult): string =>
  collectResultSync(render(value)).replaceAll(/<!--.*?-->/g, "");

describe("the table's settings and footer on the server", () => {
  beforeEach(() => {
    LitElementRenderer.renderOptions.push((element: Element) =>
      /^(ds|lab)-/.test(element.localName)
        ? { connectedCallback: true }
        : undefined,
    );
  });
  afterEach(() => {
    LitElementRenderer.renderOptions.length = 0;
  });

  it("draws the settings with the table's facts and the footer with the root's", () => {
    const page = draw(
      html`<ds-data-views .provider=${createItems("a")}><lab-table name="machines" .settings=${html`<lab-menu></lab-menu>`}><lab-part slot="footer"></lab-part></lab-table></ds-data-views>`,
    );
    expect(page).toContain("menu of machines");
    expect(page).toContain("a1,a2,a3");
  });
});

describe("a sheet repeated by nested elements", () => {
  it("is sent once per instance", () => {
    const nested = draw(
      html`${Array.from({ length: 20 }, () => html`<lab-styled></lab-styled>`)}`,
    );
    const single = draw(html`<lab-styled-bar></lab-styled-bar>`);
    console.log(
      JSON.stringify({
        sheet: sheet.length,
        nested: [nested.length, gzipSync(nested).length],
        single: [single.length, gzipSync(single).length],
      }),
    );
    expect(nested.split(".part-0 ").length - 1).toBe(20);
    expect(single.split(".part-0 ").length - 1).toBe(1);
  });
});
