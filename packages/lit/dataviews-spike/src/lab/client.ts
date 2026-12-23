import "@lit-labs/ssr-client/lit-element-hydrate-support.js";
import { ContextRoot } from "@lit/context";
import type { AnyProvider } from "../lib/context/rootContext.js";
import "../lib/DataTable/DataTable.js";
import "../lib/DataViewsFilters/DataViewsFilters.js";
import * as focus from "./focus.js";
import * as lab from "./lab.js";

Object.assign(window, { lab: { ...lab, ...focus, ContextRoot }, connect });

/** Gives every server-rendered root on the page its provider. */
function connect(create: (prefix: string) => AnyProvider = lab.createItems) {
  for (const root of document.querySelectorAll("ds-data-views")) {
    root.provider = create(root.id);
  }
}
