import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AnswerBoundary from "./AnswerBoundary.js";

function Throws(): never {
  throw new Error("secret upstream detail");
}

describe("AnswerBoundary", () => {
  it("draws its children", () => {
    render(
      <AnswerBoundary fallback={<p>Fallback</p>}>
        <p>Children</p>
      </AnswerBoundary>,
    );

    expect(screen.getByText("Children")).toBeTruthy();
  });

  it("draws the fallback in place of children that throw, never the error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <AnswerBoundary fallback={<p>Fallback</p>}>
        <Throws />
      </AnswerBoundary>,
    );

    expect(screen.getByText("Fallback")).toBeTruthy();
    expect(screen.queryByText(/secret/)).toBeNull();
    error.mockRestore();
  });
});
