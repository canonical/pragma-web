import type { Root } from "hast";
import { describe, expect, it } from "vitest";
import { SANITIZE_SCHEMA } from "./constants.js";
import createTagSchema from "./createTagSchema.js";

describe("createTagSchema", () => {
  it("allows each tag with the attributes it carries, except refused ones", () => {
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "Callout",
          properties: { title: "a", onClick: "x", style: "y" },
          children: [
            {
              type: "element",
              tagName: "Callout",
              properties: { open: true },
              children: [],
            },
          ],
        },
        {
          type: "element",
          tagName: "p",
          properties: { lang: "en" },
          children: [],
        },
      ],
    };

    const schema = createTagSchema(tree, new Set(["Callout", "Icon"]));

    expect(schema.tagNames).toEqual([
      ...(SANITIZE_SCHEMA.tagNames ?? []),
      "Callout",
      "Icon",
    ]);
    expect(schema.attributes?.Callout).toEqual(["title", "open"]);
    expect(schema.attributes?.Icon).toBeUndefined();
    expect(schema.attributes?.p).toEqual(SANITIZE_SCHEMA.attributes?.p);
  });
});
