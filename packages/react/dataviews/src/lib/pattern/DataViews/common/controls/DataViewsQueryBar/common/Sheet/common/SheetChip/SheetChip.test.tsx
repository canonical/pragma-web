/**
 * One applied clause in the sheet, read-only, its remove control its one
 * stop.
 */
import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { type ReactElement, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { createQuickFilterProvider } from "../../../../../../../../../../../testing/index.js";
import { useDataViewsRoot } from "../../../../../../../hooks/index.js";
import DataViews from "../../../../../../../Provider.js";
import { useQueryBar } from "../../../../hooks/index.js";
import SheetChip from "./SheetChip.js";

/** The chips of a query's clauses, at an address or in memory. */
const mount = (query: string, { isLinked = false } = {}) => {
  const onRemove = vi.fn();
  const { navigation } = createRecordingNavigation({ href: `/m?${query}` });
  const provider = createQuickFilterProvider(
    isLinked ? { navigation } : { query },
  );
  function Chips(): ReactElement {
    const root = useDataViewsRoot("DataViewsQueryBar");
    const { machine } = useQueryBar(useRef(null), root);
    return (
      <>
        {machine.state.get().clauses.map((clause) => (
          <SheetChip key={clause.id} clause={clause} onRemove={onRemove} />
        ))}
      </>
    );
  }
  const view = render(
    <DataViews provider={provider}>
      <Chips />
    </DataViews>,
  );
  return { onRemove, view };
};

describe("SheetChip", () => {
  it("shows a conjunct as plain parts, its remove control its one stop", () => {
    const { onRemove, view } = mount("status=deployed&status=ready");
    const chip = view.container.querySelector(".ds.query-chip");
    expect(chip).toHaveAttribute("data-control", "status__isAny__0:remove");
    expect(chip).not.toHaveAttribute("id");
    expect(chip).toHaveTextContent("status:is any ofdeployed, ready");
    expect(screen.queryByRole("group")).toBeNull();
    expect(view.container.querySelectorAll("button:not(.remove)")).toHaveLength(
      0,
    );
    const remove = screen.getByRole("button", {
      name: "Remove status is any of deployed, ready",
    });
    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledWith("status__isAny__0");
  });

  it("shows an operator spelled in words as its words alone", () => {
    const { view } = mount("name__contains=web");
    expect(view.container.querySelector(".ds.query-chip")).toHaveTextContent(
      "namecontainsweb",
    );
  });

  it("shows presence with no value part", () => {
    const { view } = mount("owner__isSet=true");
    expect(view.container.querySelectorAll("[data-part]")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Remove owner has a value" }),
    ).toBeInTheDocument();
  });

  it("shows a range's field and both bounds", () => {
    const { view } = mount("memory__gte=2&memory__lte=8");
    expect(view.container.querySelector(".ds.query-chip")).toHaveTextContent(
      "memory≥ 2 MiBat least 2 MiB≤ 8 MiBat most 8 MiB",
    );
    expect(
      screen.getByRole("button", {
        name: /^Remove memory at least 2\sMiB and at most 8\sMiB$/,
      }),
    ).toBeInTheDocument();
  });

  it("shows the search by its text", () => {
    mount("q=alder");
    expect(
      screen.getByRole("button", { name: "Remove Search for alder" }),
    ).toBeInTheDocument();
  });

  it("shows a refusal in the error tone, cleared where there is an address", () => {
    const { onRemove, view } = mount("status=melted", { isLinked: true });
    const chip = view.container.querySelector(".ds.query-chip");
    expect(chip).toHaveClass("error");
    const clear = screen.getByRole("button", { name: "Clear status" });
    expect(clear).toHaveAccessibleDescription(
      'status: "melted" is not an option of "status".',
    );
    fireEvent.click(clear);
    expect(onRemove).toHaveBeenCalledWith("refused__status");
  });

  it("clears a refusal without an address by a button, never a link", () => {
    mount("status=melted");
    expect(screen.getByRole("button")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
