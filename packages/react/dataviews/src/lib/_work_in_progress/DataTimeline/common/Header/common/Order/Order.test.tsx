import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Order } from "./index.js";

const renderOrder = (direction: "asc" | "desc" | null) => {
  const onToggle = vi.fn();
  render(
    <Order
      order={{ direction, onToggle, refusal: null, href: "/?at=desc" }}
      hydrated
    />,
  );
  return { onToggle };
};

describe("Order", () => {
  it("states the direction in force", () => {
    renderOrder("desc");
    expect(screen.getByRole("button", { name: "Latest" })).toBeInTheDocument();
  });

  it("states the other direction when the date leads ascending", () => {
    renderOrder("asc");
    expect(
      screen.getByRole("button", { name: "Earliest" }),
    ).toBeInTheDocument();
  });

  it("offers an ordering by the date when it does not lead", () => {
    renderOrder(null);
    expect(
      screen.getByRole("button", { name: "Order by date" }),
    ).toBeInTheDocument();
  });

  it("toggles the ordering on activation", () => {
    const { onToggle } = renderOrder("desc");
    fireEvent.click(screen.getByRole("button", { name: "Latest" }));
    expect(onToggle).toHaveBeenCalledOnce();
  });
});
