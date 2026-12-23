/**
 * One typed value of a quick filter's panel, over the hosts' text field:
 * what applies shown, committed on Enter or on leaving, removed when
 * emptied.
 */

import type {
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createQuickFilterProvider,
  QuickFilterHost,
} from "../../../../../../../../../../../testing/index.js";
import DataViews from "../../../../../../../Provider.js";
import TypedInput from "./TypedInput.js";

type Provider = DataViewsProvider<readonly SchemaFieldDefinition[]>;

/** The `name contains` input, over a query or at an address. */
const mount = (query?: string, href?: string) => {
  const provider = createQuickFilterProvider({
    ...(query === undefined ? {} : { query }),
    ...(href === undefined
      ? {}
      : { navigation: createRecordingNavigation({ href }).navigation }),
  }) as unknown as Provider;
  render(
    <DataViews provider={provider}>
      <p id="hint">A hint</p>
      <QuickFilterHost fields={["name"]}>
        {(filter, filters) =>
          filter.arrangement === "button" &&
          filter.kind === "text" &&
          filter.inputs
            .filter(({ operator }) => operator === "contains")
            .map((input) => (
              <TypedInput
                key={input.id}
                kind={filter.kind}
                input={input}
                hintId="hint"
                filters={filters}
                className="caller"
              />
            ))
        }
      </QuickFilterHost>
    </DataViews>,
  );
  return provider;
};

const findInput = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "name contains" });

describe("TypedInput", () => {
  it("keeps a caller's class beside its own on its root", () => {
    mount();
    expect(
      findInput().closest(".ds.data-views-quick-filter-typed"),
    ).toHaveClass("caller");
  });

  it("abandons what is typed on Escape: the blur after commits nothing", () => {
    const provider = mount("name__contains=web");
    fireEvent.change(findInput(), { target: { value: "host-9" } });
    fireEvent.keyDown(findInput(), { key: "Escape" });
    expect(findInput()).toHaveValue("web");
    fireEvent.blur(findInput());
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "name", operator: "contains", operands: ["web"] },
    ]);
    // What is typed after commits again.
    fireEvent.change(findInput(), { target: { value: "host-1" } });
    fireEvent.blur(findInput());
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "name", operator: "contains", operands: ["host-1"] },
    ]);
  });

  it("shows what applies at its address, described by its hint", () => {
    mount("name__contains=web");
    expect(findInput()).toHaveValue("web");
    expect(findInput()).toHaveAccessibleDescription("A hint");
    expect(findInput()).not.toHaveAttribute("inputmode");
  });

  it("names itself as the wire spells its clause, where asked", () => {
    mount(undefined, "/hosts");
    expect(findInput()).toHaveAttribute("name", "name__contains");
  });

  it("commits on Enter, and removes the value once emptied", () => {
    const provider = mount();
    fireEvent.change(findInput(), { target: { value: "host-1" } });
    fireEvent.keyDown(findInput(), { key: "Enter" });
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "name", operator: "contains", operands: ["host-1"] },
    ]);
    fireEvent.change(findInput(), { target: { value: "" } });
    fireEvent.blur(findInput());
    expect(provider.store.query.state.get().slice.filter).toEqual([]);
  });
});
