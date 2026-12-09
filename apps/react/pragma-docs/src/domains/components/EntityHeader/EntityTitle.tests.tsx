import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import EntityTitle from "./EntityTitle.js";

describe("EntityTitle", () => {
  it("offers a break after each dot without changing the name", () => {
    render(<EntityTitle title="SideNavigation.SecondaryNavigation" />);

    const heading = screen.getByRole("heading", {
      level: 1,
      name: "SideNavigation.SecondaryNavigation",
    });
    expect(heading.id).toBe("component-entity-title");
    expect(heading.textContent).toBe("SideNavigation.SecondaryNavigation");
    expect(heading.querySelectorAll("wbr")).toHaveLength(1);
  });

  it("renders a name without dots as plain text", () => {
    expect(renderToStaticMarkup(<EntityTitle title="Button" />)).toBe(
      '<h1 id="component-entity-title">Button</h1>',
    );
  });
});
