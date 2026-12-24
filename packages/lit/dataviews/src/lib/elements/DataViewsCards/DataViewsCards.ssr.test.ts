import { machineCollection } from "@canonical/dataviews-core/testing";
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider } from "../../../../testing/index.js";
import { createColumns } from "../../columns/index.js";
import { connectDataViews } from "../../server/index.js";
import "../DataViews/index.js";
import "./index.js";

connectDataViews();

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name", header: "Host" }, { field: "status" }],
});

describe("a server draws the cards", () => {
  it("writes their shadow root declaratively, with the page's cards and checkboxes that wait for scripts", () => {
    const markup = collectResultSync(
      render(
        html`<ds-data-views
          .provider=${createStoryProvider({ query: "page=2&size=5" })}
          ><ds-data-views-cards
            label="Machines"
            title-column="name"
            selectable
            .columns=${columns}
          ></ds-data-views-cards
        ></ds-data-views>`,
      ),
    );

    expect(markup).toMatch(
      /<ds-data-views-cards[^>]*><template shadowroot="open" shadowrootmode="open"><style>/,
    );
    expect(markup).toContain(".ds.data-cards");
    expect(markup.match(/role="listitem"/g)).toHaveLength(5);
    expect(markup).toContain("fir.example.com");
    expect(markup).not.toContain("alder.example.com");
    expect(markup.match(/type="checkbox"/g)).toHaveLength(6);
    expect(markup.match(/<input[^>]*disabled/g)).toHaveLength(6);
  });

  it("throws for cards it cannot draw, as a browser's do", () => {
    const drawCards = (title: string) =>
      collectResultSync(
        render(
          html`<ds-data-views-cards
            label="Machines"
            title-column=${title}
            .provider=${createStoryProvider()}
            .columns=${columns}
          ></ds-data-views-cards>`,
        ),
      );

    expect(() => drawCards("host")).toThrow('names no column "host"');
    expect(drawCards("name")).toContain('role="list"');
  });
});
