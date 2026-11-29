import { createMemoryNavigation } from "@canonical/dataviews-core";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createMachineProvider } from "../../../../../../../../../testing/index.js";
import DataViews from "../../../../../Provider.js";
import SearchForm from "./SearchForm.js";

describe("SearchForm", () => {
  it.fails("wraps the field in a GET form whose submission is held once scripts run", () => {
    const { provider } = createMachineProvider({
      navigation: createMemoryNavigation({ params: "status=failed" }),
    });
    render(
      <DataViews provider={provider}>
        <SearchForm hasHref>
          <input type="search" name="q" aria-label="Filter" />
        </SearchForm>
      </DataViews>,
    );
    const { form } = screen.getByRole<HTMLInputElement>("searchbox", {
      name: "Filter",
    });
    if (form === null) {
      throw new Error("the field sits in no form");
    }
    expect(form.parentElement?.tagName).toBe("SEARCH");
    expect(form).toHaveAttribute("method", "get");
    expect(fireEvent.submit(form)).toBe(false);
  });

  it("leaves the field alone without an address", () => {
    const { provider } = createMachineProvider();
    render(
      <DataViews provider={provider}>
        <SearchForm hasHref={false}>
          <input type="search" aria-label="Filter" />
        </SearchForm>
      </DataViews>,
    );
    expect(document.querySelector("search")).toBeNull();
    expect(screen.getByRole("searchbox", { name: "Filter" })).toBeVisible();
  });
});
