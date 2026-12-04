import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ItemSecondary from "./ItemSecondary.js";

describe("ItemSecondary SSR", () => {
  it("renders without hydration errors", () => {
    const html = renderToString(<ItemSecondary>Settings</ItemSecondary>);
    expect(html).toContain("ds side-navigation-item-secondary");
    expect(html).toContain('aria-expanded="false"');
  });
});
