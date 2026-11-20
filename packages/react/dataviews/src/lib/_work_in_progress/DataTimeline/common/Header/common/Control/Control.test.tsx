import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Control } from "./index.js";

describe("Control", () => {
  it("leads to the query as a link before scripts take over", () => {
    render(
      <Control
        href="/?at=desc"
        hydrated={false}
        label="Order"
        onActivate={vi.fn()}
      >
        Latest
      </Control>,
    );
    const link = screen.getByRole("link", { name: "Order" });
    expect(link).toHaveAttribute("href", "/?at=desc");
    expect(link).toHaveTextContent("Latest");
  });

  it("draws nothing before scripts where there is nowhere to lead", () => {
    const { container } = render(
      <Control href={null} hydrated={false} label="Reset" onActivate={vi.fn()}>
        Reset
      </Control>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("is a button once scripts take over, activating on click", () => {
    const onActivate = vi.fn();
    render(
      <Control href="/?at=desc" hydrated label="Order" onActivate={onActivate}>
        Latest
      </Control>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Order" }));
    expect(onActivate).toHaveBeenCalledOnce();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
