import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it } from "vitest";
import { createQuickFilterProvider } from "../../../../../../../../testing/index.js";
import { useDataViewsRoot } from "../../../../hooks/index.js";
import DataViews from "../../../../Provider.js";
import type { UseQuickFiltersResult } from "./types.js";
import useQuickFilters from "./useQuickFilters.js";

/** Every reading of the hook, in order. */
const readings: UseQuickFiltersResult[] = [];

/** The pool's options as plain buttons, and one outside the quick filters. */
function Host({ title }: { readonly title: string }) {
  const part = useRef<HTMLDivElement>(null);
  const reading = useQuickFilters(part, useDataViewsRoot("Host"), ["pool"]);
  readings.push(reading);
  const { machine, filters } = reading;
  return (
    <>
      <div ref={part} title={title}>
        {filters.map(
          (filter) =>
            filter.arrangement === "button" &&
            filter.kind === "choices" && (
              <div key={filter.field}>
                {filter.options.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    data-control={id}
                    onFocus={() => machine.arrive(id)}
                    onBlur={machine.leave}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ),
        )}
      </div>
      <button type="button">Outside</button>
      <button
        type="button"
        onClick={() => machine.type("pool:search", "pool-1")}
      >
        Narrow
      </button>
    </>
  );
}

const mount = () => {
  const provider = createQuickFilterProvider();
  const draw = (title: string) => (
    <DataViews provider={provider}>
      <Host title={title} />
    </DataViews>
  );
  const { rerender } = render(draw("one"));
  return { rerenderAs: (title: string) => rerender(draw(title)) };
};

const focus = (name: string) =>
  act(() => screen.getByRole("button", { name }).focus());

describe("useQuickFilters", () => {
  it("keeps its machine and its filters while the fields say the same", () => {
    const { rerenderAs } = mount();
    const before = readings.at(-1);
    rerenderAs("two");
    expect(readings.at(-1)?.machine).toBe(before?.machine);
    expect(readings.at(-1)?.filters).toBe(before?.filters);
  });

  it("moves focus to the control that takes the place of one that goes", () => {
    mount();
    focus("pool-01");
    fireEvent.click(screen.getByRole("button", { name: "Narrow" }));
    expect(screen.queryByRole("button", { name: "pool-01" })).toBeNull();
    expect(screen.getByRole("button", { name: "pool-10" })).toHaveFocus();
  });

  it("leaves focus that went elsewhere", () => {
    mount();
    focus("pool-01");
    focus("Outside");
    fireEvent.click(screen.getByRole("button", { name: "Narrow" }));
    expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus();
  });
});
