import { declareCapabilities } from "@canonical/dataviews-core";
import {
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactElement, useRef } from "react";
import { describe, expect, it } from "vitest";
import { useDataViewsRoot } from "../../../../hooks/index.js";
import DataViews from "../../../../Provider.js";
import type { DataViewsFiltersProps } from "../types.js";
import type { UseFiltersResult } from "./types.js";
import useFilters from "./useFilters.js";

/** What the hook returned last. */
let latest: UseFiltersResult | undefined;
/** The operators its texts could be matched by, in each render. */
let offered: (string | null)[] = [];

const Probe = ({
  primary,
  isOpenAlready = false,
}: Pick<DataViewsFiltersProps, "primary"> & {
  readonly isOpenAlready?: boolean;
}): ReactElement => {
  const formRef = useRef<HTMLFormElement>(null);
  const root = useDataViewsRoot("Probe");
  const result = useFilters(formRef, root, { primary });
  latest = result;
  offered.push(
    ...result.state.controls.flatMap((control) =>
      control.kind === "text" ? [control.match?.current ?? null] : [],
    ),
  );
  return (
    <form ref={formRef}>
      <input aria-label="Cores from" data-control="cores:gte" />
      <details
        ref={result.moreRef}
        open={isOpenAlready || result.state.more?.open}
      >
        <summary ref={result.summaryRef}>More filters</summary>
      </details>
    </form>
  );
};

const mount = (
  props: Parameters<typeof Probe>[0],
  { provider } = createMachineProvider(),
) => (
  <DataViews provider={provider}>
    <Probe {...props} />
  </DataViews>
);

const isMoreOpen = () => latest?.state.more?.open;

describe("useFilters", () => {
  it("holds one machine while the marks say the same", () => {
    const fixture = createMachineProvider();
    const { rerender } = render(mount({ primary: ["name"] }, fixture));
    const first = latest?.filters;
    act(() => first?.setMoreOpen(true));
    rerender(mount({ primary: ["name"] }, fixture));
    expect(latest?.filters).toBe(first);
    expect(isMoreOpen()).toBe(true);
    rerender(mount({ primary: ["status"] }, fixture));
    expect(isMoreOpen()).toBe(false);
  });

  it("offers how a text matches from the first render, where scripts run", () => {
    offered = [];
    const capabilities = declareCapabilities(machines, {
      filter: { name: true },
    });
    render(mount({}, createMachineProvider({ capabilities })));
    expect(offered.at(0)).toBe("contains");
  });

  it("takes in a disclosure opened before scripts ran", () => {
    render(mount({ primary: ["name"], isOpenAlready: true }));
    expect(isMoreOpen()).toBe(true);
  });

  it("keeps the disclosure open under another provider", () => {
    const { rerender } = render(mount({ primary: ["name"] }));
    act(() => latest?.filters.setMoreOpen(true));
    rerender(mount({ primary: ["name"] }));
    expect(isMoreOpen()).toBe(true);
  });

  it("opens and closes by the summary, in place of the platform", () => {
    render(mount({ primary: ["name"] }));
    const summary = screen.getByText("More filters");
    // False: the platform's own toggle is stopped, or it would open twice.
    expect(fireEvent.click(summary)).toBe(false);
    expect(isMoreOpen()).toBe(true);
    expect(fireEvent.click(summary)).toBe(false);
    expect(isMoreOpen()).toBe(false);
  });

  it("moves focus where a command asks", () => {
    render(mount({}));
    act(() => latest?.filters.type("cores:gte", "4"));
    act(() => latest?.filters.choose("cores:gte:clear"));
    expect(screen.getByRole("textbox", { name: "Cores from" })).toHaveFocus();
  });
});
