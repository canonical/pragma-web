/**
 * One applied clause's chip: what it reads from the query state, and what
 * it hands the bar.
 */
import type {
  QueryPredicateClause,
  QuerySearchClause,
} from "@canonical/dataviews-core/bindings";
import {
  createMachineProvider,
  installPopoverStandIn,
} from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { QueryInput } from "../../../../../../../component/QueryInput/index.js";
import { QueryChips } from "../../../../../../../group/QueryChips/index.js";
import DataViews from "../../../../../Provider.js";
import QueryBarChip from "./QueryBarChip.js";
import type { QueryBarChipProps } from "./types.js";

let uninstall: () => void;
beforeAll(() => {
  uninstall = installPopoverStandIn();
});
afterAll(() => uninstall());

const running: QueryPredicateClause = {
  kind: "predicate",
  id: "status__isAny__0",
  refs: [{ field: "status", operator: "isAny", nth: 0 }],
  predicate: { field: "status", operator: "isAny", operands: ["running"] },
  condition: "inclusion",
};

const search: QuerySearchClause = {
  kind: "search",
  id: "search",
  refs: [],
  search: "web",
};

/** The chip over a provider standing on a query, inside a field. */
const mount = (
  clause: QueryPredicateClause | QuerySearchClause,
  query: string,
  props: Partial<QueryBarChipProps> = {},
  native: Readonly<Record<string, string>> = {},
) => {
  const handlers = {
    onActivate: vi.fn(),
    onRemove: vi.fn(),
    onTypedChange: vi.fn(),
    onEntryKeyDown: vi.fn(),
  };
  const fixture = createMachineProvider({
    initialState: { query },
  });
  const Chip = () => {
    const group = fixture.provider.store.query;
    return (
      <QueryInput
        label="Filter"
        value=""
        onValueChange={() => undefined}
        hiddenLabel={String}
      >
        <QueryChips label="Applied filters">
          <QueryBarChip
            clause={clause}
            group={group}
            edit={null}
            {...handlers}
            {...props}
            {...native}
          />
        </QueryChips>
      </QueryInput>
    );
  };
  render(
    <DataViews provider={fixture.provider}>
      <Chip />
    </DataViews>,
  );
  return { ...fixture, handlers };
};

describe("QueryBarChip", () => {
  it("takes a caller's native props on its chip", () => {
    mount(running, "status=running", {}, { title: "Mine", className: "mine" });
    const chip = document.querySelector(".ds.query-chip");
    expect(chip).toHaveAttribute("title", "Mine");
    expect(chip).toHaveClass("mine");
  });

  it("shows its conjunct as it applies, and hands it to the bar", () => {
    const { handlers } = mount(running, "status=running");
    expect(
      screen.getByRole("group", { name: "status is running" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "running" }));
    const applied = {
      kind: "predicate",
      origin: {
        id: "status__isAny__0",
        ref: running.refs[0],
        held: running.predicate,
      },
      field: "status",
      operator: "isAny",
      operands: ["running"],
    };
    expect(handlers.onActivate).toHaveBeenCalledWith(applied, "value");
    fireEvent.click(
      screen.getByRole("button", { name: "Remove status is running" }),
    );
    expect(handlers.onRemove).toHaveBeenCalledWith(applied);
  });

  it("follows its conjunct, and shows nothing once it is gone", () => {
    const { provider } = mount(running, "status=running");
    act(() => {
      provider.store.query.setSearch("alpha");
    });
    expect(
      screen.getByRole("group", { name: "status is running" }),
    ).toBeInTheDocument();
    act(() => {
      provider.store.query.clear(["filter"]);
    });
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("shows the search as it applies, and follows it", () => {
    const { provider } = mount(search, "q=web");
    expect(
      screen.getByRole("group", { name: "Search for web" }),
    ).toBeInTheDocument();
    act(() => {
      provider.store.query.setSearch("db");
    });
    expect(
      screen.getByRole("group", { name: "Search for db" }),
    ).toBeInTheDocument();
    act(() => {
      provider.store.query.setSearch("");
    });
    expect(
      screen.getByRole("group", { name: "Search for" }),
    ).toBeInTheDocument();
  });

  it("shows the edit standing in it in place of what applies", () => {
    mount(running, "status=running", {
      edit: {
        draft: {
          kind: "predicate",
          origin: {
            id: running.id,
            ref: running.refs[0],
            held: running.predicate,
          },
          field: "status",
          operator: "isAny",
          operands: ["running", "failed"],
        },
        part: "value",
        typed: "x",
        invalid: null,
      },
    });
    expect(
      screen.getByRole("combobox", { name: "Value for status" }),
    ).toHaveValue("x");
    expect(
      screen.getByRole("button", { name: "running, failed" }),
    ).toBeInTheDocument();
  });
});
