import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider } from "../../../../testing/index.js";
import { connectDataViews } from "../../server/index.js";
import "./index.js";

connectDataViews();

const draw = (type: string, field: string): string =>
  collectResultSync(
    render(
      html`<ds-data-views-chart
        type=${type}
        field=${field}
        .provider=${createStoryProvider({
          query: "status=failed",
          facets: ["status", "cores"],
        })}
      ></ds-data-views-chart>`,
    ),
  );

describe("a server draws the chart", () => {
  it("draws the bars and their table from the facets of the query it renders", () => {
    const markup = draw("bar", "status");

    expect(markup).toMatch(
      /<ds-data-views-chart[^>]*><template shadowroot="open" shadowrootmode="open"><style>/,
    );
    expect(markup).toContain(".ds.data-chart");
    expect(markup).toContain('role="img"');
    expect(markup.match(/class="bar"/g)).toHaveLength(3);
    expect(markup).not.toContain("Loading…");
  });

  it("draws the range the query's records hold", () => {
    expect(draw("range", "cores")).toContain(
      'aria-label="Cores: a range chart from 2 to 8"',
    );
  });

  it("throws for a chart it cannot draw, as a browser's does", () => {
    expect(() => draw("range", "status")).toThrow("draws a number field");
  });
});
