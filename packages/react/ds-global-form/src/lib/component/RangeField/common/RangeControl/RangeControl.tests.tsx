import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RangeControl } from "./RangeControl.js";

describe("RangeControl", () => {
  it("takes the native default as its default value when uncontrolled", () => {
    render(<RangeControl name="volume" min={0} max={10} required />);
    const number = screen.getByRole("spinbutton");
    expect(number).toHaveValue(5);
    expect(number).not.toHaveAttribute("required");
    expect(screen.getByRole("slider")).toHaveValue("5");
  });

  it("shows a controlled value without a default value", () => {
    render(
      <RangeControl
        name="volume"
        min={0}
        max={10}
        value="3"
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole("spinbutton")).toHaveValue(3);
    expect(screen.getByRole("slider")).toHaveValue("3");
  });

  it("leaves the slider at the minimum while a controlled value is empty", () => {
    render(
      <RangeControl
        name="volume"
        min={2}
        max={10}
        value=""
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole("spinbutton")).toHaveValue(null);
    expect(screen.getByRole("slider")).toHaveValue("2");
  });
});
