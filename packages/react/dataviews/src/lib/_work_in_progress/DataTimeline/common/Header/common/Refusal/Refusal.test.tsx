import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Refusal } from "./index.js";

describe("Refusal", () => {
  it("says why the last change was refused, under the control it describes", () => {
    const { container } = render(
      <Refusal id="filter-refusal" refusal="offline" />,
    );
    const said = screen.getByText("offline");
    expect(said).toHaveAttribute("id", "filter-refusal");
    expect(container.querySelector(".refusal")).toBe(said);
  });

  it("says nothing while nothing was refused", () => {
    const { container } = render(
      <Refusal id="filter-refusal" refusal={null} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
