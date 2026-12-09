import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ButtonVariants } from "./ButtonExamples.js";

type Families = Parameters<typeof ButtonVariants>[0]["families"];

const node = (name: string, curie: string) => ({
  uri: `ds:${curie}`,
  name,
  _meta: { curie },
});

describe("button variants", () => {
  it("renders each modifier family as the group heading Guidelines uses", () => {
    const families = [
      {
        family: node("Anticipation", "global.modifier.anticipation"),
        variants: [
          {
            modifier: node("Caution", "global.modifier.caution"),
            props: { anticipation: "caution" },
          },
          {
            modifier: node("Destructive", "global.modifier.destructive"),
            props: { anticipation: "destructive" },
          },
        ],
      },
    ] as unknown as Families;
    const { container } = render(<ButtonVariants families={families} />);
    const section = container.querySelector(
      '.reference-prose[data-layout="compact"]',
    );
    expect(section).not.toBeNull();
    const family = screen.getByRole("heading", {
      level: 3,
      name: "Anticipation",
    });
    expect(family.parentElement?.className).toBe("reference-prose-row");
    expect(section?.contains(family)).toBe(true);
    for (const label of ["Caution", "Destructive"]) {
      const row = screen
        .getByRole("heading", { level: 4, name: label })
        .closest(".reference-prose-subrow");
      expect(row?.closest(".reference-prose-content")).not.toBeNull();
      expect(row?.querySelector("button")).not.toBeNull();
    }
  });
});
