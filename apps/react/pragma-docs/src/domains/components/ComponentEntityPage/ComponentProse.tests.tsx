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

  it("pulls a modifier family label out as a group heading with its modifier rows", () => {
    render(
      <ComponentProse
        heading="Guidelines"
        scope="guidelines"
        compact
        families={[{ name: "Anticipation", modifiers: ["Constructive"] }]}
        source={
          "# Hierarchy\n\n**Primary**\n\nFirst.\n\n**Anticipation modifier family**\n\n**Constructive**\n\nCreates.\n\n**Combinations**\n\nMix."
        }
      />,
    );
    const family = screen.getByRole("heading", {
      level: 3,
      name: "Anticipation modifier family",
    });
    const hierarchy = screen.getByRole("heading", {
      level: 3,
      name: "Hierarchy",
    });
    const row = (name: string) =>
      screen
        .getByRole("heading", { level: 4, name })
        .closest(".reference-prose-row");
    expect(row("Constructive")).toBe(family.closest(".reference-prose-row"));
    expect(row("Primary")).toBe(hierarchy.closest(".reference-prose-row"));
  });

  it("keeps the blocks of a family label, such as an image, in the promoted group", () => {
    const { container } = render(
      <ComponentProse
        heading="Guidelines"
        scope="guidelines"
        compact
        families={[{ name: "Anticipation", modifiers: ["Constructive"] }]}
        source={
          "# Hierarchy\n\n**Anticipation modifier family**\n\n![Diagram](diagram.png)\n\n**Constructive**\n\nCreates."
        }
      />,
    );
    const family = screen
      .getByRole("heading", { level: 3, name: "Anticipation modifier family" })
      .closest(".reference-prose-row");
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(family?.querySelector("img")).not.toBeNull();
  });

  it("holds the source order: rows after a family continue the parent group below it", () => {
    const { container } = render(
      <ComponentProse
        heading="Guidelines"
        scope="guidelines"
        compact
        families={[{ name: "Anticipation", modifiers: ["Constructive"] }]}
        source={
          "# Hierarchy\n\n**Primary**\n\nFirst.\n\n**Anticipation modifier family**\n\n**Constructive**\n\nCreates.\n\n**Combinations**\n\nMix."
        }
      />,
    );
    const labels = [
      ...container.querySelectorAll(
        ".reference-prose-row > h3, .reference-prose-subrow > h4",
      ),
    ].map((heading) => heading.textContent);
    expect(labels).toEqual([
      "Hierarchy",
      "Primary",
      "Anticipation modifier family",
      "Constructive",
      "Combinations",
    ]);
    const hierarchy = screen.getByRole("heading", {
      level: 3,
      name: "Hierarchy",
    });
    const combinations = screen
      .getByRole("heading", { level: 4, name: "Combinations" })
      .closest(".reference-prose-row");
    expect(combinations?.querySelector("h3")).toBeNull();
    expect(combinations?.getAttribute("aria-labelledby")).toBe(hierarchy.id);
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
