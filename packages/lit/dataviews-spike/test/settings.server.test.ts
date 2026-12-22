import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
import { expect, it } from "vitest";
import { createItems } from "../src/lab/lab.js";
import "../src/lib/DataTable/DataTable.js";
import "../src/lib/DataTableSettingsMenu/DataTableSettingsMenu.js";
import connectDataViews from "../src/lib/server.js";

it("draws the settings menu of a page that imports it, for its own table", () => {
  connectDataViews();
  const columns = [{ field: "id", header: "Id" }];
  const page = collectResultSync(
    render(
      html`<ds-data-table id="one" settings .provider=${createItems("a")} .columns=${columns}></ds-data-table><ds-data-table id="two" settings .provider=${createItems("b")} .columns=${columns}></ds-data-table>`,
    ),
  ).replaceAll(/<!--.*?-->/g, "");
  expect(page).toContain("<button>one: Id</button>");
  expect(page).toContain("<button>two: Id</button>");
});
