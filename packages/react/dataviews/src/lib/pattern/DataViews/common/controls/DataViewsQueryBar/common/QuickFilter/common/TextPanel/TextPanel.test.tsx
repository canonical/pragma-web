/**
 * A text's panel over the quick filters' hosts: one input per operator
 * offered, each committing its own clause.
 */

import type {
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createQuickFilterProvider,
  QuickFilterHost,
} from "../../../../../../../../../../../testing/index.js";
import DataViews from "../../../../../../../Provider.js";
import TextPanel from "./TextPanel.js";
import type { TextPanelProps } from "./types.js";

type Provider = DataViewsProvider<readonly SchemaFieldDefinition[]>;

/** The panel of the hosts' name, with what a caller hands its root. */
const mount = (provider: Provider, root: Partial<TextPanelProps> = {}) =>
  render(
    <DataViews provider={provider}>
      <QuickFilterHost fields={["name"]}>
        {(filter, filters) =>
          filter.arrangement === "button" &&
          filter.kind === "text" && (
            <TextPanel
              {...root}
              key={filter.field}
              filter={filter}
              filters={filters}
            />
          )
        }
      </QuickFilterHost>
    </DataViews>,
  );

describe("TextPanel", () => {
  it("offers one input per operator, each committing its own clause", () => {
    const provider = createQuickFilterProvider({
      query: "name__startsWith=ex",
    }) as unknown as Provider;
    mount(provider);
    expect(
      screen.getByRole("textbox", { name: "name starts with" }),
    ).toHaveValue("ex");
    const contains = screen.getByRole("textbox", { name: "name contains" });
    expect(contains).toHaveValue("");
    fireEvent.change(contains, { target: { value: "host-1" } });
    fireEvent.keyDown(contains, { key: "Enter" });
    expect(provider.store.query.state.get().slice.filter).toEqual(
      expect.arrayContaining([
        { field: "name", operator: "contains", operands: ["host-1"] },
        { field: "name", operator: "startsWith", operands: ["ex"] },
      ]),
    );
  });

  it("takes a caller's native props on its root", () => {
    const provider = createQuickFilterProvider({}) as unknown as Provider;
    mount(provider, { id: "panel", className: "mine", title: "Name" });
    const panel = document.getElementById("panel");
    expect(panel).toHaveClass("ds", "data-views-quick-filter-text", "mine");
    expect(panel).toHaveAttribute("title", "Name");
  });
});
