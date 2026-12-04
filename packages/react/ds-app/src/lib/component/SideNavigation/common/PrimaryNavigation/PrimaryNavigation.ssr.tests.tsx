import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PrimaryNavigation from "./PrimaryNavigation.js";

describe("PrimaryNavigation SSR", () => {
  it("renders without hydration errors", () => {
    const html = renderToString(<PrimaryNavigation />);
    expect(html).toContain('class="ds side-navigation-primary"');
    expect(html).toContain('data-expanded="true"');
  });
});
