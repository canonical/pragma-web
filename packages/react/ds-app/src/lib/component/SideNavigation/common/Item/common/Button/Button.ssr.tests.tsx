import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Button from "./Button.js";

describe("Button SSR", () => {
  it("renders without hydration errors", () => {
    const html = renderToString(<Button>Log out</Button>);
    expect(html).toContain(
      'class="ds side-navigation-item" data-variant="button"',
    );
    expect(html).toContain("Log out");
    expect(html).toContain('type="button"');
  });
});
