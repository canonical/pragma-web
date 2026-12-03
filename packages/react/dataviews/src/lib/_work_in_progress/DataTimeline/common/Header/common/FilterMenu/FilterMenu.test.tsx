import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FilterMenu } from "./index.js";

const filter = (hrefs: readonly (string | null)[]) => ({
  field: "actor",
  label: "Actor",
  refusal: null,
  onSelect: vi.fn(),
  options: [
    { value: "jane", label: "Jane Doe", applied: true, href: hrefs[0] ?? null },
    {
      value: "john",
      label: "John Roe",
      applied: false,
      href: hrefs[1] ?? null,
    },
  ],
});

describe("FilterMenu", () => {
  it("is a disclosure of links to each value before scripts take over", () => {
    render(
      <FilterMenu
        filter={filter(["/?actor=john", "/?actor=jane"])}
        hydrated={false}
      />,
    );
    expect(screen.getByRole("link", { name: "Jane Doe" })).toHaveAttribute(
      "href",
      "/?actor=john",
    );
    expect(screen.getByRole("link", { name: "Jane Doe" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("link", { name: "John Roe" })).toHaveAttribute(
      "href",
      "/?actor=jane",
    );
  });

  it("draws nothing before scripts where no value has a query to lead to", () => {
    const { container } = render(
      <FilterMenu filter={filter([null, null])} hydrated={false} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("is the design system's menu once scripts take over", () => {
    render(
      <FilterMenu filter={filter(["/?actor=john", "/?actor=jane"])} hydrated />,
    );
    expect(screen.getByRole("button", { name: "Actor" })).toBeInTheDocument();
  });
});
