import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SecondaryNavigation from "./SecondaryNavigation.js";

describe("SecondaryNavigation SSR", () => {
  it("renders without hydration errors", () => {
    const html = renderToString(
      <SecondaryNavigation title="Settings" root={{ key: "settings" }} />,
    );
    expect(html).toContain("ds side-navigation-secondary");
    expect(html).toContain('<nav aria-label="Settings">');
  });
});
