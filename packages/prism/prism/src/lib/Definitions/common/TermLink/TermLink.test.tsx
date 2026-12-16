import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DefinitionsSite } from "../../../../testing/definitionsSite.js";
import TermLink from "./TermLink.js";

describe("TermLink", () => {
  it("links to the term's page, with the anchor's own props", async () => {
    render(
      <DefinitionsSite>
        <TermLink className="extra" name="definitions" term="ds:Tier">
          Tier
        </TermLink>
      </DefinitionsSite>,
    );

    const link = await screen.findByRole("link", { name: "Tier" });

    expect(link).toHaveAttribute("href", "/definitions/ds%3ATier");
    expect(link).toHaveClass("extra");
    expect(link).not.toHaveAttribute("aria-current");
  });

  it("marks the term on show", async () => {
    render(
      <DefinitionsSite>
        <TermLink current name="definitions" term="ds:Tier">
          Tier
        </TermLink>
      </DefinitionsSite>,
    );

    expect(await screen.findByRole("link", { name: "Tier" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
