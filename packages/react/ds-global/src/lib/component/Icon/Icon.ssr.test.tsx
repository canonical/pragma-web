import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { square } from "../../../testing/fixtures.js";
import Component from "./Icon.js";
import type { IconProps } from "./types.js";

/** The server markup of the Icon with the square glyph. */
const renderMarkup = (props: Partial<IconProps> = {}): string =>
  renderToString(
    <Component icon="user" {...props}>
      {square}
    </Component>,
  );

describe("Icon SSR", () => {
  it("doesn't throw", () => {
    expect(() => renderMarkup()).not.toThrow();
  });

  it("renders the glyph inline, stamped as a symbol", () => {
    expect(renderMarkup({ className: "test-class" })).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon test-class" aria-hidden="true"><symbol id="_R_0_-user" viewBox="0 0 16 16"><path d="M1 1h14v14H1z" fill="currentColor"></path></symbol><use href="#_R_0_-user"></use></svg>',
    );
  });

  it("renders a named image when aria-label is provided", () => {
    const body = renderMarkup({ "aria-label": "User" });
    expect(body).toContain('role="img"');
    expect(body).toContain('aria-label="User"');
    expect(body).not.toContain("aria-hidden");
  });
});
