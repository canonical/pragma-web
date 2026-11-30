import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Component from "./Card.js";

describe("Card SSR", () => {
  it("doesn't throw", () => {
    expect(() => {
      renderToString(<Component />);
    }).not.toThrow();
  });

  it("renders", () => {
    const html = renderToString(<Component />);
    expect(html).toContain("<div");
    expect(html).toContain("</div>");
  });

  it("applies className", () => {
    const html = renderToString(<Component className="test-class" />);
    const rootClass = html.match(/^<div\b[^>]*?\sclass="([^"]*)"/)?.[1];
    expect(rootClass?.split(" ")).toEqual(
      expect.arrayContaining(["ds", "card", "test-class"]),
    );
  });
});
