import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider } from "../../../../../testing/index.js";
import "../../../../lib/elements/DataViews/index.js";
import { connectDataViews } from "../../../../lib/server/index.js";
import "./ConnectedRecordList.js";

connectDataViews();

const list = html`<docs-connected-record-list
  label="Machines"
  selectable
  .nameRecord=${({ name }: { readonly name: string }) => name}
  .sortBy=${{ field: "name", label: "Sort by host" }}
></docs-connected-record-list>`;

describe("docs-connected-record-list on a server", () => {
  it("lists the rows of the root around it, and draws no control a script must drive", () => {
    const provider = createStoryProvider({ query: "page=1&size=5" });

    const markup = collectResultSync(
      render(
        html`<ds-data-views .provider=${provider}>${list}</ds-data-views>`,
      ),
      // The sheets' own words name the elements they are about.
    ).replaceAll(/<style>[\s\S]*?<\/style>/g, "");

    expect(markup.match(/<li>/g)).toHaveLength(5);
    expect(markup).toContain("alder.example.com");
    expect(markup).not.toMatch(/<input|<button|<fieldset/);
  });

  it("throws outside every root", () => {
    expect(() => collectResultSync(render(list))).toThrow(
      "<docs-connected-record-list> has no provider: it is in no <ds-data-views> and was given none.",
    );
  });
});
