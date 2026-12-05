import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PreviewHeading from "./PreviewHeading.js";

describe("PreviewHeading", () => {
  it("renders the given tag with its content and no attribute", () => {
    const { container } = render(
      <PreviewHeading as="h3">Title</PreviewHeading>,
    );

    const heading = container.querySelector("h3");
    expect(heading).toHaveTextContent("Title");
    expect(heading?.attributes).toHaveLength(0);
  });
});
