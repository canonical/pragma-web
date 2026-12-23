/**
 * A text's panel over the quick filters' hosts: one input per operator
 * offered, each committing its own clause.
 */

import type {
  DataViewsProvider,
  QueryState,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { listFieldConjuncts } from "@canonical/dataviews-core/bindings";
import { fireEvent, render, screen } from "@testing-library/react";
import { useMemo } from "react";
import { describe, expect, it, vi } from "vitest";
import { createQuickFilterProvider } from "../../../../../../../../../../../testing/index.js";
import { useDataViewsValue } from "../../../../../../../../../hooks/index.js";
import DataViews from "../../../../../../../Provider.js";
import { isSameConjuncts } from "../../utils/index.js";
import TextPanel from "./TextPanel.js";
import type { TextPanelProps } from "./types.js";

type Provider = DataViewsProvider<readonly SchemaFieldDefinition[]>;

function Host({
  provider,
  root,
}: {
  readonly provider: Provider;
  /** What a caller hands the panel's root. */
  readonly root?: Partial<TextPanelProps>;
}) {
  const group = provider.store.query;
  const select = useMemo(
    () => (state: QueryState) => listFieldConjuncts(state, "name"),
    [],
  );
  const conjuncts = useDataViewsValue(group.state, {
    select: select,
    isEqual: isSameConjuncts,
  });
  return (
    <TextPanel
      {...root}
      definition={{ field: "name", kind: "text" }}
      label="name"
      conjuncts={conjuncts}
      group={group}
      named={false}
      onCommit={vi.fn()}
      onInvalid={vi.fn()}
    />
  );
}

describe("TextPanel", () => {
  it("offers one input per operator, each committing its own clause", () => {
    const provider = createQuickFilterProvider({
      query: "name__startsWith=ex",
    }) as unknown as Provider;
    render(
      <DataViews provider={provider}>
        <Host provider={provider} />
      </DataViews>,
    );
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
    render(
      <DataViews provider={provider}>
        <Host
          provider={provider}
          root={{ id: "panel", className: "mine", title: "Name" }}
        />
      </DataViews>,
    );
    const panel = document.getElementById("panel");
    expect(panel).toHaveClass("ds", "data-views-quick-filter-text", "mine");
    expect(panel).toHaveAttribute("title", "Name");
  });
});
