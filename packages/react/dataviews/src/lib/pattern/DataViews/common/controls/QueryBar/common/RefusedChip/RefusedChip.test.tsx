/**
 * A refused filter or search as a read-only chip in the error tone, which
 * reads its own refusal from the query state.
 */

import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createMachineProvider,
  installPopoverStandIn,
} from "../../../../../../../../../testing/index.js";
import { QueryInput } from "../../../../../../../component/QueryInput/index.js";
import { QueryChips } from "../../../../../../../group/QueryChips/index.js";
import DataViews from "../../../../../Provider.js";
import type { QueryRefusedClause } from "../../types.js";
import RefusedChip from "./RefusedChip.js";

let uninstall: () => void;
beforeAll(() => {
  uninstall = installPopoverStandIn();
});
afterAll(() => uninstall());

/** The clause of a refused `status`, as the bar lists it. */
const status: QueryRefusedClause = {
  kind: "refused",
  id: "refused__status",
  refs: [],
  issue: { parameter: "status", field: "status", code: "invalid", reason: "" },
};

/** The chip over a provider at an address, or in memory, inside a field. */
const mount = (config: {
  readonly href?: string;
  readonly query?: string;
  readonly root?: Readonly<Record<string, string>>;
}) => {
  const onClear = vi.fn();
  const navigation =
    config.href === undefined
      ? undefined
      : createRecordingNavigation({ href: config.href }).navigation;
  const { provider } = createMachineProvider({
    ...(navigation === undefined ? {} : { navigation }),
    ...(config.query === undefined
      ? {}
      : { initialState: { query: config.query } }),
  });
  const Chip = () => {
    const group = provider.store.query;
    return (
      <QueryInput
        label="Filter"
        value=""
        onValueChange={() => undefined}
        hiddenLabel={String}
      >
        <QueryChips label="Applied filters">
          <RefusedChip
            clause={status}
            group={group}
            onClear={onClear}
            {...config.root}
          />
        </QueryChips>
      </QueryInput>
    );
  };
  render(
    <DataViews provider={provider}>
      <Chip />
    </DataViews>,
  );
  return { onClear, navigation };
};

describe("RefusedChip", () => {
  it.fails("takes a caller's native props on its chip", () => {
    mount({
      query: "status=melted",
      root: { title: "Mine", className: "mine" },
    });
    const chip = document.querySelector(".ds.query-chip");
    expect(chip).toHaveAttribute("title", "Mine");
    expect(chip).toHaveClass("mine");
  });

  it("names a refused filter by its field, describes why, and clears it", () => {
    const { onClear } = mount({ href: "/m?status=melted" });
    expect(document.querySelector(".ds.query-chip")).toHaveClass("error");
    const clear = screen.getByRole("button", { name: "Clear status" });
    expect(clear).toHaveAccessibleDescription(/^status: .*melted/);
    fireEvent.click(clear);
    expect(onClear).toHaveBeenCalledWith(status);
  });

  it("reads its own refusal, so another link's reason shows", () => {
    const { navigation } = mount({ href: "/m?status=melted" });
    act(() => {
      navigation?.navigate(new URLSearchParams("status=frozen"), {
        history: "replace",
      });
    });
    expect(
      screen.getByRole("button", { name: "Clear status" }),
    ).toHaveAccessibleDescription(/frozen/);
    // Once the refusal is gone, the chip shows nothing.
    act(() => {
      navigation?.navigate(new URLSearchParams(""), { history: "replace" });
    });
    expect(document.querySelector(".ds.query-chip")).toBeNull();
  });

  it("offers a clear in memory, its reason as its description", () => {
    mount({ query: "status=melted" });
    expect(
      screen.getByRole("button", { name: "Clear status" }),
    ).toHaveAccessibleDescription(/melted/);
  });
});
