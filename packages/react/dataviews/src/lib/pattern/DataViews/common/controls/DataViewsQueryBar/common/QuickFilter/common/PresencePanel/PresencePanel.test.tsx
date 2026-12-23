/**
 * A presence's panel over the quick filters' hosts: three radios, each
 * committing at once.
 */

import {
  createDataViewsProvider,
  type DataViewsProvider,
  declareCapabilities,
  type SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  buildPage,
  createManualSource,
  createRecordingNavigation,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  createQuickFilterProvider,
  QuickFilterHost,
  type QuickFilterHostProps,
  type QuickHost,
  quickHostCollection,
  quickHosts,
} from "../../../../../../../../../../../testing/index.js";
import DataViews from "../../../../../../../Provider.js";
import PresencePanel from "./PresencePanel.js";
import type { PresencePanelProps } from "./types.js";

type Provider = DataViewsProvider<readonly SchemaFieldDefinition[]>;

const tree = (
  provider: Provider,
  announce?: QuickFilterHostProps["announce"],
  root: Partial<PresencePanelProps> = {},
) => (
  <DataViews provider={provider}>
    <QuickFilterHost fields={["owner"]} announce={announce}>
      {(filter, filters) =>
        filter.arrangement === "button" &&
        filter.kind === "presence" && (
          <PresencePanel
            {...root}
            key={filter.field}
            filter={filter}
            filters={filters}
          />
        )
      }
    </QuickFilterHost>
  </DataViews>
);

/** A provider standing at an address, which names the radios. */
const createAddressed = (href: string): Provider =>
  createQuickFilterProvider({
    navigation: createRecordingNavigation({ href }).navigation,
  }) as unknown as Provider;

describe("PresencePanel", () => {
  it("marks the choice that applies, and commits each choice at once", () => {
    const provider = createQuickFilterProvider({
      query: "owner__isSet=false",
    }) as unknown as Provider;
    render(tree(provider));
    expect(screen.getByRole("group", { name: "owner" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Has no value" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Has a value" }));
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "owner", operator: "isSet", operands: [true] },
    ]);
    fireEvent.click(screen.getByRole("radio", { name: "Any" }));
    expect(provider.store.query.state.get().slice.filter).toEqual([]);
    // Once scripts run, the radios share a name of the panel's own.
    const names = screen
      .getAllByRole("radio")
      .map((radio) => radio.getAttribute("name"));
    expect(new Set(names).size).toBe(1);
    expect(names.at(0)).not.toBe("owner__isSet");
  });

  it("names each radio as the wire spells it, where asked", () => {
    render(tree(createAddressed("/hosts")));
    expect(screen.getByRole("radio", { name: "Any" })).toHaveAttribute(
      "value",
      "",
    );
    const set = screen.getByRole("radio", { name: "Has a value" });
    expect(set).toHaveAttribute("name", "owner__isSet");
    expect(set).toHaveAttribute("value", "true");
  });

  it("renders unnamed radios before scripts run, where nothing is asked", () => {
    const provider = createQuickFilterProvider() as unknown as Provider;
    expect(renderToString(tree(provider))).not.toContain("name=");
  });

  it("leaves every radio in the Tab order before scripts run, for the browser to rove", () => {
    const provider = createAddressed("/hosts?owner__isSet=true");
    expect(renderToString(tree(provider))).not.toContain("tabindex");
  });

  it("says there is nothing to choose where the source offers no presence", () => {
    const source = createManualSource<QuickHost>({
      capabilities: declareCapabilities(quickHostCollection, {
        filter: { zone: ["isAny"] },
        facets: ["zone"],
      }),
      answer: () => buildPage(quickHosts),
    });
    render(
      tree(
        createDataViewsProvider({
          collection: quickHostCollection,
          source: source.source,
          facets: ["zone"],
        }) as unknown as Provider,
      ),
    );
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText("No options")).toBeInTheDocument();
  });

  it("says why a choice was refused", () => {
    const source = createManualSource<QuickHost>({
      capabilities: declareCapabilities(quickHostCollection, {
        filter: { owner: ["isSet"], zone: ["isAny"] },
        facets: ["zone"],
      }),
      answer: () => buildPage(quickHosts),
      listRefusals: ({ slice }) =>
        slice.filter.length > 0
          ? [
              {
                part: "filter",
                code: "unsupported-combination",
                field: "owner",
                operator: "isSet",
                reason: "owners are private",
              },
            ]
          : [],
    });
    const announce = vi.fn();
    render(
      tree(
        createDataViewsProvider({
          collection: quickHostCollection,
          source: source.source,
          facets: ["zone"],
        }) as unknown as Provider,
        announce,
      ),
    );
    fireEvent.click(screen.getByRole("radio", { name: "Has a value" }));
    expect(announce).toHaveBeenCalledWith(
      expect.stringContaining("Owners are private"),
    );
    // Any, already chosen, commits nothing.
    fireEvent.click(screen.getByRole("radio", { name: "Any" }));
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it("takes a caller's native props on its root fieldset", () => {
    const provider = createQuickFilterProvider({}) as unknown as Provider;
    render(
      tree(provider, undefined, {
        id: "panel",
        className: "mine",
        title: "Owner",
      }),
    );
    const panel = screen.getByRole("group", { name: "owner" });
    expect(panel).toHaveAttribute("id", "panel");
    expect(panel).toHaveClass("ds", "data-views-quick-filter-presence", "mine");
    expect(panel).toHaveAttribute("title", "Owner");
  });
});
