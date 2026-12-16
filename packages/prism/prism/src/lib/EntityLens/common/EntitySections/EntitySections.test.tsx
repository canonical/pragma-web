import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import EntitySections from "./EntitySections.js";

function Summary({ uri }: { readonly uri: string }) {
  return <p>{`Summary of ${uri}`}</p>;
}

describe("EntitySections", () => {
  it("draws each section under its heading, anchored by the view author's id, with a list of them", () => {
    render(
      <EntitySections
        className="extra"
        data-testid="sections"
        sections={[
          { id: "summary", heading: "Summary", content: Summary },
          { id: "more", heading: "More", content: Summary },
        ]}
        uri="https://example.com/a"
      />,
    );

    expect(screen.getByRole("link", { name: "More" })).toHaveAttribute(
      "href",
      "#more",
    );
    expect(screen.getByRole("heading", { name: "Summary" })).toHaveAttribute(
      "id",
      "summary",
    );
    expect(
      screen.getAllByText("Summary of https://example.com/a"),
    ).toHaveLength(2);
    expect(screen.getByTestId("sections")).toHaveClass(
      "prism-entity-sections",
      "extra",
    );
  });

  it("lists no sections when there is only one", () => {
    render(
      <EntitySections
        sections={[{ id: "summary", heading: "Summary", content: Summary }]}
        uri="https://example.com/a"
      />,
    );

    expect(screen.queryByRole("navigation")).toBeNull();
  });
});
