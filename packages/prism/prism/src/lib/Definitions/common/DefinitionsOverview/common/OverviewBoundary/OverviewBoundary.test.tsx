import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import OverviewBoundary from "./OverviewBoundary.js";

function Throws(): never {
  throw new Error("chunk failed");
}

describe("OverviewBoundary", () => {
  it("draws the canvas", () => {
    render(
      <OverviewBoundary fallback={<p>Fallback</p>}>
        <p>Canvas</p>
      </OverviewBoundary>,
    );

    expect(screen.getByText("Canvas")).toBeTruthy();
  });

  it("draws the fallback in place of a canvas that cannot be drawn", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <OverviewBoundary fallback={<p>Fallback</p>}>
        <Throws />
      </OverviewBoundary>,
    );

    expect(screen.getByText("Fallback")).toBeTruthy();
    error.mockRestore();
  });
});
