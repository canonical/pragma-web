/**
 * Regression: without scripts, the sort panel still reorders and removes.
 *
 * Before the fix, the server render of the panel listed the terms and
 * offered nothing to act with, and no other no-script path led to an
 * ordering of several terms: a reader with scripts off could not put a
 * later term first, or take one out, anywhere on the page.
 */

import { decodeQuery } from "@canonical/dataviews-core";
import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildMachine,
  createMachineProvider,
  declareMachineOrdering,
  machines,
} from "../../../testing/index.js";
import {
  DataViews,
  DataViewsSortPanel,
} from "../../lib/pattern/DataViews/index.js";

describe("regression 0025 — the sort panel offered no path without scripts", () => {
  it("links a later term's move up to the ordering with it first", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
      capabilities: declareMachineOrdering(null),
      navigation: createRecordingNavigation({ href: "/machines" }).navigation,
    });
    provider.store.query.setSort([
      { field: "status", direction: "asc" },
      { field: "cores", direction: "desc" },
    ]);
    const markup = renderToString(
      <DataViews provider={provider}>
        <DataViewsSortPanel />
      </DataViews>,
    );
    const href = markup
      .match(/<a href="\/machines\?([^"]*)"[^>]*data-control="cores:up"/)
      ?.at(1);
    expect(href).toBeDefined();
    const params = new URLSearchParams((href ?? "").replaceAll("&amp;", "&"));
    expect(decodeQuery({ schema: machines.schema, params }).slice.sort).toEqual(
      [
        { field: "cores", direction: "desc" },
        { field: "status", direction: "asc" },
      ],
    );
  });
});
