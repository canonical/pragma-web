import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GraphSite } from "../../../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../../../testing/lensSite.js";
import articleView from "../../../../articleView.js";
import factsView from "../../../../factsView.js";
import EntityViewsNav from "./EntityViewsNav.js";

const uri = "https://example.com/a";
const encoded = encodeURIComponent(uri);

describe("EntityViewsNav", () => {
  it("links each view to its route and marks the one on show", () => {
    render(
      <GraphSite routes={lensRoutes} url="/notes">
        <EntityViewsNav
          className="extra"
          current="notes:article"
          name="notes"
          uri={uri}
          views={[
            ["facts", factsView],
            ["article", articleView],
          ]}
        />
      </GraphSite>,
    );

    const nav = screen.getByRole("navigation", { name: "Views" });

    expect(nav).toHaveClass("prism-entity-views-nav", "extra");
    expect(screen.getByRole("link", { name: "Facts" })).toHaveAttribute(
      "href",
      `/notes/${encoded}`,
    );
    expect(screen.getByRole("link", { name: "Facts" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: "Article" })).toHaveAttribute(
      "href",
      `/notes/${encoded}/article`,
    );
    expect(screen.getByRole("link", { name: "Article" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
