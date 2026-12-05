import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import Component from "./Spinner.svelte";

/** The server markup, without Svelte's hydration comments. */
const renderHtml = (...args: Parameters<typeof render>): string =>
  render(...args).container.innerHTML.replace(/<!--[^>]*-->/g, "");

describe("Spinner SSR", () => {
  it("doesn't throw", () => {
    expect(() => {
      render(Component);
    }).not.toThrow();
  });

  it("renders the spinner icon inline", () => {
    const body = renderHtml(Component);
    expect(body).toContain(
      '<symbol id="s1-spinner" viewBox="0 0 16 16"><g><path',
    );
    expect(body).toContain('<use href="#s1-spinner"></use></svg>');
  });

  it("applies class", () => {
    const body = renderHtml(Component, { props: { class: "test-class" } });
    expect(body).toContain(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon spinner test-class" aria-hidden="true">',
    );
  });

  it("renders a named image when aria-label is provided", () => {
    const body = renderHtml(Component, {
      props: { "aria-label": "Loading" },
    });
    expect(body).toContain('role="img"');
    expect(body).toContain('aria-label="Loading"');
    expect(body).not.toContain("aria-hidden");
  });
});
