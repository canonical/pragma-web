import { machineCollection } from "@canonical/dataviews-core/testing";
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider } from "../../../../testing/index.js";
import { createColumns } from "../../columns/index.js";
import { connectDataViews } from "../../server/index.js";
import "../DataViews/index.js";
import "../DataViewsTable/index.js";
import "./index.js";

connectDataViews();

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name", rowHeader: true }],
});

const draw = (template: unknown): string => collectResultSync(render(template));

describe("a server draws the renderer switch", () => {
  it("draws the first renderer alone, in the root's reach, and no choice to make", () => {
    const markup = draw(
      html`<ds-data-views
        .provider=${createStoryProvider({ query: "page=1&size=5" })}
        ><ds-renderer-switch
          .renderers=${[
            {
              id: "table",
              label: "Table",
              content: html`<ds-data-views-table
                label="Machines"
                .columns=${columns}
              ></ds-data-views-table>`,
            },
            { id: "list", label: "List", content: html`<p>A list</p>` },
          ]}
        ></ds-renderer-switch
      ></ds-data-views>`,
    );

    expect(markup).toMatch(
      /<ds-renderer-switch[^>]*><template shadowroot="open" shadowrootmode="open"><style>/,
    );
    expect(markup).toContain('data-renderer="table"');
    expect(markup).not.toContain('data-renderer="list"');
    expect(markup).not.toContain('class="choice"');
    expect(markup).toContain('aria-label="Show as"');
    // The table inside the switch's shadow root found the root, and its rows.
    expect(markup.match(/class="ds data-table-row"/g)).toHaveLength(5);
  });

  it("throws outside a root with no words of its own, and with no renderer", () => {
    const list = [{ id: "list", label: "List", content: "A list" }];

    expect(() =>
      draw(html`<ds-renderer-switch .renderers=${list}></ds-renderer-switch>`),
    ).toThrow("<ds-renderer-switch> has no provider");
    expect(() =>
      draw(html`<ds-renderer-switch .messages=${{}}></ds-renderer-switch>`),
    ).toThrow("<ds-renderer-switch> requires at least one renderer");
    expect(
      draw(
        html`<ds-renderer-switch
          .messages=${{}}
          .renderers=${list}
        ></ds-renderer-switch>`,
      ),
    ).toContain("A list");
  });
});
