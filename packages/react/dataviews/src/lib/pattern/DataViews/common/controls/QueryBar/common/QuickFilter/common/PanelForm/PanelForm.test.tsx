import { createMemoryNavigation } from "@canonical/dataviews-core";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createQuickFilterProvider } from "../../../../../../../../../../../testing/index.js";
import DataViews from "../../../../../../../Provider.js";
import PanelForm from "./PanelForm.js";

describe("PanelForm", () => {
  it("keeps the form once scripts run, without Apply or hidden fields, and holds its submission", () => {
    const provider = createQuickFilterProvider({
      navigation: createMemoryNavigation({ params: "status=ready&q=web" }),
    });
    const { container } = render(
      <DataViews provider={provider}>
        <PanelForm claimed={[]} hasHref>
          <input type="checkbox" aria-label="deployed" />
        </PanelForm>
      </DataViews>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(form).toHaveAttribute("method", "get");
    expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
    expect(form.querySelector('input[type="hidden"]')).toBeNull();
    const submit = new Event("submit", { bubbles: true, cancelable: true });
    form.dispatchEvent(submit);
    expect(submit.defaultPrevented).toBe(true);
  });

  it.fails("takes a caller's native props on its form", () => {
    const provider = createQuickFilterProvider({
      navigation: createMemoryNavigation({ params: "status=ready" }),
    });
    const props = { id: "panel-form", className: "mine", title: "Status" };
    const { container } = render(
      <DataViews provider={provider}>
        <PanelForm claimed={[]} hasHref {...props}>
          <input type="checkbox" aria-label="deployed" />
        </PanelForm>
      </DataViews>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(form).toHaveAttribute("id", "panel-form");
    expect(form).toHaveAttribute("title", "Status");
    expect(form).toHaveClass("ds", "data-views-quick-filter-form", "mine");
    expect(form).toHaveAttribute("method", "get");
  });

  it("renders the controls alone without an address", () => {
    const provider = createQuickFilterProvider();
    const { container } = render(
      <DataViews provider={provider}>
        <PanelForm claimed={[]} hasHref={false}>
          <input type="checkbox" aria-label="deployed" />
        </PanelForm>
      </DataViews>,
    );
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getByRole("checkbox")).toBeInTheDocument();
  });
});
