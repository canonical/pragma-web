import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ComponentProse from "./ComponentProse.js";

describe("component reference prose", () => {
  it("keeps introductions, lists and nested group headings on their own lanes", () => {
    const { container } = render(
      <ComponentProse
        heading="Guidelines"
        scope="guidelines"
        compact
        source={
          "Introduction.\n\n## Content\n\n### Labels\n\n- Use a verb.\n- Keep it short.\n\n### Warnings\n\nExplain the consequence."
        }
      />,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Guidelines" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Content" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 4, name: "Labels" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 4, name: "Warnings" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(
      container.querySelector(".reference-prose-subrow .reference-reading ul"),
    ).not.toBeNull();
    expect(
      screen.getByText("Introduction.").closest(".reference-section"),
    ).not.toBeNull();
  });

  it("preserves inline markup in bold subsection labels and scopes duplicate heading IDs", () => {
    render(
      <>
        <ComponentProse
          heading="Usage"
          scope="usage"
          source={"## Labels\n\nUse **clear** wording."}
        />
        <ComponentProse
          heading="Guidelines"
          scope="guidelines"
          compact
          source={"## Labels\n\n**Word choice**\n\nUse *verbs*."}
        />
      </>,
    );
    const labels = screen.getAllByRole("heading", { name: "Labels" });
    expect(labels[0]?.id).toBe("usage-user-content-labels");
    expect(labels[1]?.id).toBe("guidelines-user-content-labels");
    expect(
      screen.getByRole("heading", { level: 4, name: "Word choice" }),
    ).toBeInTheDocument();
    expect(screen.getByText("verbs").tagName).toBe("EM");
  });
});
