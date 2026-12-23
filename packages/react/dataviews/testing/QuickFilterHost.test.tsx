import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DataViews from "../src/lib/pattern/DataViews/Provider.js";
import createQuickFilterProvider from "./createQuickFilterProvider.js";
import QuickFilterHost from "./QuickFilterHost.js";

describe("QuickFilterHost", () => {
  it("hands each filter over with the machine, which speaks where asked", () => {
    const announce = vi.fn();
    render(
      <DataViews provider={createQuickFilterProvider()}>
        <QuickFilterHost fields={["status", "pool"]} announce={announce}>
          {(filter, filters) => (
            <button
              key={filter.field}
              type="button"
              onClick={() => filters.choose("status:word:string:ready")}
            >
              {filter.label}
            </button>
          )}
        </QuickFilterHost>
      </DataViews>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: /pool/ }));
    expect(announce).toHaveBeenCalledWith(
      expect.stringContaining("Added status is ready."),
    );
  });
});
