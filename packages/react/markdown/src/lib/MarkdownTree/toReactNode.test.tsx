import type { MarkdownRoot } from "@canonical/markdown-core";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import toReactNode from "./toReactNode.js";

describe("toReactNode", () => {
  it("sets on an element only the properties its tag may carry, even unguarded", () => {
    const tree: MarkdownRoot = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "a",
          properties: {
            href: "/a",
            title: null,
            target: "_top",
            formAction: "https://evil.example/",
          },
          children: [{ type: "text", value: "x" }],
        },
      ],
    };

    expect(renderToStaticMarkup(toReactNode(tree, {}) as ReactElement)).toBe(
      '<a href="/a">x</a>',
    );
  });
});
