import { gzipSync } from "node:zlib";
import { LitElementRenderer, render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { css, html, LitElement, type TemplateResult, unsafeCSS } from "lit";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createItems, items } from "../src/lab/lab.js";
import { DataViewsController } from "../src/lib/context/RootConsumer.js";
import "../src/lib/DataTable/DataTable.js";
import connectDataViews from "../src/lib/server.js";
import type { AnyColumn } from "../src/lib/types.js";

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

const columns: readonly AnyColumn[] = [
  {
    field: "id",
    header: "Id",
    rowHeader: true,
    cell: ({ rowId }) => html`<app-rows></app-rows>${rowId}`,
  } as AnyColumn,
  { field: "kind", header: "Kind" },
];

class AppRows extends LitElement {
  private readonly dataViews = new DataViewsController(this, items);
  override render() {
    return html`<b>${this.dataViews.scope?.provider.store.result.state.get().rows.ids.join()}</b>`;
  }
}
customElements.define("app-rows", AppRows);

describe("the table on the server", () => {
  beforeEach(() => {
    connectDataViews();
  });
  afterEach(() => {
    LitElementRenderer.renderOptions.length = 0;
  });

  it("reads its id, and refuses settings without one", () => {
    const provider = createItems("a");
    expect(
      draw(
        html`<ds-data-table id="machines" settings .provider=${provider} .columns=${columns}></ds-data-table>`,
      ),
    ).toContain('id="machines"');
    expect(() =>
      draw(
        html`<ds-data-table settings .provider=${provider} .columns=${columns}></ds-data-table>`,
      ),
    ).toThrow(/needs an id with settings/);
  });

  // Its own file has the page that does import the menu: the server compiles
  // a template once, and an element defined after that is never drawn in it.
  it("draws the settings tag alone in a page that does not import the menu", () => {
    expect(
      draw(
        html`<ds-data-table id="machines" settings .provider=${createItems("a")} .columns=${columns}></ds-data-table>`,
      ),
    ).toMatch(
      /<td class="settings"><ds-data-table-settings-menu><\/ds-data-table-settings-menu><\/td>/,
    );
  });

  it("is the root of its cells when it has a provider of its own", () => {
    const page = draw(
      html`<ds-data-views .provider=${createItems("b")}><ds-data-table id="t" .provider=${createItems("a")} .columns=${columns}></ds-data-table></ds-data-views>`,
    );
    expect(page).toContain("<b>a1,a2,a3</b>");
    expect(page).not.toContain("b1");
  });

  it("throws with no provider and no root, and draws nothing in an empty root", () => {
    expect(() => draw(html`<lab-part></lab-part>`)).toThrow(/has no provider/);
    expect(draw(html`<ds-data-views></ds-data-views>`)).toContain("<slot>");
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
