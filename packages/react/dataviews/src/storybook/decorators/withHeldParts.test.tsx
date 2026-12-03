import type { Decorator } from "@storybook/react-vite";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import withHeldParts from "./withHeldParts.js";

const Story = () => <p>Story</p>;

describe("withHeldParts", () => {
  it("draws the story, and releases its hold as it unmounts", () => {
    const hold = { release: vi.fn(async () => {}) };
    const { unmount } = render(
      withHeldParts(Story, {
        loaded: { hold },
      } as unknown as Parameters<Decorator>[1]),
    );
    expect(screen.getByText("Story")).toBeInTheDocument();
    expect(hold.release).not.toHaveBeenCalled();
    unmount();
    expect(hold.release).toHaveBeenCalledOnce();
  });

  it("releases nothing without a hold", () => {
    const { unmount } = render(
      withHeldParts(Story, {
        loaded: {},
      } as unknown as Parameters<Decorator>[1]),
    );
    expect(() => unmount()).not.toThrow();
  });
});
