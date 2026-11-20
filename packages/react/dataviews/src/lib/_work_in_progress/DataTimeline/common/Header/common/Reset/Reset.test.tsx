import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Reset } from "./index.js";

describe("Reset", () => {
  it("leads to the unrestricted query before scripts take over", () => {
    render(<Reset reset={{ href: "/", onReset: vi.fn() }} hydrated={false} />);
    expect(screen.getByRole("link", { name: "Reset filters" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("lifts every restriction on activation once scripts take over", () => {
    const onReset = vi.fn();
    render(<Reset reset={{ href: "/", onReset }} hydrated />);
    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it("draws nothing before scripts where there is nowhere to lead", () => {
    const { container } = render(
      <Reset reset={{ href: null, onReset: vi.fn() }} hydrated={false} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
