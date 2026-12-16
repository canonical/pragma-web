import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Secondary from "./Secondary.js";

describe("Secondary SSR", () => {
  it("renders without hydration errors", () => {
    const html = renderToString(<Secondary>Settings</Secondary>);
    expect(html).toContain(
      'class="ds side-navigation-item" data-variant="secondary"',
    );
    expect(html).toContain('aria-expanded="false"');
  });
});
