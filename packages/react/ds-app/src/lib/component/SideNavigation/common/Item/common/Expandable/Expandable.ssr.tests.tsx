import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Expandable from "./Expandable.js";

describe("Expandable SSR", () => {
  it("renders without hydration errors", () => {
    const html = renderToString(
      <Expandable heading="Hardware" defaultExpanded>
        <li>Machines</li>
      </Expandable>,
    );
    expect(html).toContain(
      'class="ds side-navigation-item" data-variant="expandable"',
    );
    expect(html).toContain("Hardware");
    expect(html).toContain("Machines");
  });
});
