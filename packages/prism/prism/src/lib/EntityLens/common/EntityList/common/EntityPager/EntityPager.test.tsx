import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GraphSite } from "../../../../../../testing/graph/index.js";
import { lensRoutes } from "../../../../../../testing/lensSite.js";
import EntityPager from "./EntityPager.js";

function renderPager(
  previous: string | null | undefined,
  next: string | null | undefined,
) {
  render(
    <GraphSite routes={lensRoutes} url="/notes">
      <EntityPager
        className="extra"
        label="Notes"
        name="notes"
        next={next}
        previous={previous}
      />
    </GraphSite>,
  );
}

describe("EntityPager", () => {
  it("links to the pages before and after by their cursors", () => {
    renderPager("101", "200");

    expect(screen.getByRole("navigation", { name: "Notes pages" })).toHaveClass(
      "prism-entity-pager",
      "extra",
    );
    expect(screen.getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "href",
      "/notes?before=101",
    );
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute(
      "href",
      "/notes?after=200",
    );
  });

  it("links only to the pages there are", () => {
    renderPager(null, undefined);

    expect(screen.queryByRole("link")).toBeNull();
  });
});
