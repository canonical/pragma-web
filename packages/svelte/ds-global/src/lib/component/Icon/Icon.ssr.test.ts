import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import Component from "./Icon.svelte";
import { square } from "./test.fixtures.svelte";

/** The server markup, without Svelte's hydration comments. */
const html = (props: Record<string, unknown> = {}): string =>
  render(Component, {
    props: { icon: "user", children: square, ...props },
  }).container.innerHTML.replace(/<!--[^>]*-->/g, "");

describe("Icon SSR", () => {
  it("doesn't throw", () => {
    expect(() => html()).not.toThrow();
  });

  it("renders the glyph inline, stamped as a symbol", () => {
    expect(html({ class: "test-class" })).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon test-class" aria-hidden="true"><symbol id="s1-user" viewBox="0 0 16 16"><path d="M1 1h14v14H1z" fill="currentColor"></path></symbol><use href="#s1-user"></use></svg>',
    );
  });

  it("renders a named image when aria-label is provided", () => {
    const body = html({ "aria-label": "User" });
    expect(body).toContain('role="img"');
    expect(body).toContain('aria-label="User"');
    expect(body).not.toContain("aria-hidden");
  });
});
