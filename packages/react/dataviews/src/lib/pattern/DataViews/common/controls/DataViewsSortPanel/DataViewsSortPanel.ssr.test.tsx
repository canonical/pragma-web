/**
 * On the server the panel lists the terms, and each move and removal is a
 * real link to the ordering it leads to, from the first page: nothing to
 * press until scripts run, and nothing offered without a location to lead
 * to.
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
} from "../../../../../../../testing/index.js";
import DataViews from "../../../Provider.js";
import DataViewsSortPanel from "./DataViewsSortPanel.js";

/**
 * Server markup of a root holding the panel, over a provider already sorted
 * by status then cores and on the third page of 25: started from a snapshot,
 * because a sort command would itself reset the page the links must reset.
 */
const renderPanel = (href: string | null): string => {
  const { provider } = createMachineProvider({
    rows: [buildMachine("m-1", "alpha")],
    capabilities: declareMachineOrdering(null),
    ...(href === null
      ? {}
      : { navigation: createRecordingNavigation({ href }).navigation }),
    initialState: {
      query: "sort=status__asc&sort=cores__desc&page=3&size=25",
    },
  });
  return renderToString(
    <DataViews provider={provider}>
      <DataViewsSortPanel />
    </DataViews>,
  );
};

/** The destination of each link in server markup, by the control it names. */
const listPanelLinks = (markup: string): ReadonlyMap<string, URLSearchParams> =>
  new Map(
    [
      ...markup.matchAll(
        /<a href="\/machines\?([^"]*)"[^>]*data-control="([^"]+)"/g,
      ),
    ].map((match) => [
      match.at(2) ?? "",
      new URLSearchParams((match.at(1) ?? "").replaceAll("&amp;", "&")),
    ]),
  );

describe("DataViewsSortPanel SSR", () => {
  it("lists each term with its direction, and no button", () => {
    const markup = renderPanel("/machines");
    expect(markup).toContain("status, ascending");
    expect(markup).toContain("cores, descending");
    expect(markup).not.toContain("<button");
  });

  it("links each move and removal to the ordering it leads to, from page one", () => {
    // The location carries the query, so it is where the provider stands.
    const links = listPanelLinks(
      renderPanel(
        "/machines?tab=inventory&sort=status__asc&sort=cores__desc&page=3&size=25",
      ),
    );
    // Each term reverses first; the first cannot move up, nor the last down.
    expect([...links.keys()]).toEqual([
      "status:reverse",
      "status:down",
      "status:remove",
      "cores:reverse",
      "cores:up",
      "cores:remove",
    ]);
    const decode = (control: string) => {
      const params = links.get(control);
      if (params === undefined) {
        throw new Error(`no link for ${control}`);
      }
      expect(params.get("tab")).toBe("inventory");
      return decodeQuery({ schema: machines.schema, params });
    };
    const reversed = [
      { field: "cores", direction: "desc" },
      { field: "status", direction: "asc" },
    ];
    expect(decode("status:down").slice.sort).toEqual(reversed);
    expect(decode("cores:up").slice.sort).toEqual(reversed);
    expect(decode("status:remove").slice.sort).toEqual([
      { field: "cores", direction: "desc" },
    ]);
    expect(decode("cores:remove").slice.sort).toEqual([
      { field: "status", direction: "asc" },
    ]);
    // From the first page, at the size the reader chose.
    for (const control of links.keys()) {
      expect(decode(control).window.page).toBe(1);
      expect(decode(control).window.size).toBe(25);
    }
  });

  it("links each term's reversal to the ordering it leads to, from page one", () => {
    const links = listPanelLinks(renderPanel("/machines"));
    const reverse = (control: string) => {
      const params = links.get(control);
      if (params === undefined) {
        throw new Error(`no link for ${control}`);
      }
      return decodeQuery({ schema: machines.schema, params });
    };
    expect(reverse("status:reverse").slice.sort).toEqual([
      { field: "status", direction: "desc" },
      { field: "cores", direction: "desc" },
    ]);
    expect(reverse("cores:reverse").slice.sort).toEqual([
      { field: "status", direction: "asc" },
      { field: "cores", direction: "asc" },
    ]);
    expect(reverse("cores:reverse").window.page).toBe(1);
  });

  it("offers no link without a location to lead to", () => {
    const markup = renderPanel(null);
    expect(markup).toContain("status, ascending");
    expect(markup).not.toContain("<a ");
  });
});
