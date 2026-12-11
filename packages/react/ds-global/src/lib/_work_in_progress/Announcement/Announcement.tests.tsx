import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Announcement from "./Announcement.js";

describe("Announcement", () => {
  it("renders content", () => {
    render(<Announcement severity="information">Test content</Announcement>);
    expect(screen.getByText("Test content")).toBeInTheDocument();
  });

  it("renders an optional heading", () => {
    render(
      <Announcement severity="information" heading="Subject">
        Body
      </Announcement>,
    );
    expect(screen.getByText("Subject")).toBeInTheDocument();
    expect(screen.getByText("Body")).toBeInTheDocument();
  });

  it("omits the heading when not provided", () => {
    const { container } = render(
      <Announcement severity="information">Body</Announcement>,
    );
    expect(container.querySelector(".heading")).toBeNull();
  });

  it("holds paragraphs in the content", () => {
    render(
      <Announcement severity="information" heading="Subject">
        <p>Body</p>
      </Announcement>,
    );
    expect(screen.getByText("Subject").tagName).toBe("P");
    expect(screen.getByText("Body").parentElement?.tagName).toBe("DIV");
  });

  it("applies the severity modifier class", () => {
    const { container } = render(
      <Announcement severity="error">Body</Announcement>,
    );
    expect(container.querySelector(".ds.announcement")).toHaveClass("error");
  });

  it("renders a decorative icon element", () => {
    const { container } = render(
      <Announcement severity="information">Body</Announcement>,
    );
    const icon = container.querySelector(".icon");
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("applies custom className", () => {
    const { container } = render(
      <Announcement severity="information" className="custom-class">
        Content
      </Announcement>,
    );
    const root = container.querySelector(".ds.announcement");
    expect(root).toHaveClass("custom-class");
  });

  it("passes through additional props", () => {
    render(
      <Announcement severity="information" data-testid="test-component">
        Content
      </Announcement>,
    );
    expect(screen.getByTestId("test-component")).toBeInTheDocument();
  });
});
