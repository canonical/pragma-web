import type { Blockquote, PhrasingContent, Root } from "mdast";
import { describe, expect, it } from "vitest";
import remarkAdmonitions from "./remarkAdmonitions.js";

/** A quote holding one paragraph with the given content. */
function quote(...children: PhrasingContent[]): Blockquote {
  return { type: "blockquote", children: [{ type: "paragraph", children }] };
}

/** Mark the admonitions of a tree, and return it. */
function mark(...children: Root["children"]): Root {
  const tree: Root = { type: "root", children };
  remarkAdmonitions()(tree);
  return tree;
}

describe("remarkAdmonitions", () => {
  it("marks a quote opening with a marker, and takes the marker away", () => {
    expect(
      mark(quote({ type: "text", value: "[!WARNING]\nCareful." })).children[0],
    ).toEqual({
      type: "blockquote",
      data: { hProperties: { dataAdmonition: "warning" } },
      children: [
        { type: "paragraph", children: [{ type: "text", value: "Careful." }] },
      ],
    });
  });

  it("takes the hard break after a marker, and an empty paragraph, away", () => {
    expect(
      mark(
        quote(
          { type: "text", value: "[!NOTE]" },
          { type: "break" },
          { type: "text", value: "a" },
        ),
      ).children[0],
    ).toMatchObject({
      children: [{ children: [{ type: "text", value: "a" }] }],
    });
    expect(
      mark(quote({ type: "text", value: "[!TIP]" })).children[0],
    ).toMatchObject({ children: [] });
  });

  it("marks nested quotes and leaves other quotes as they are", () => {
    const tree = mark(
      quote({
        type: "emphasis",
        children: [{ type: "text", value: "[!NOTE]" }],
      }),
      quote({ type: "text", value: "[!OTHER]" }),
      { type: "blockquote", children: [] },
      {
        type: "list",
        children: [
          {
            type: "listItem",
            children: [quote({ type: "text", value: "[!CAUTION]" })],
          },
        ],
      },
    );

    expect(JSON.stringify(tree).match(/dataAdmonition/g)).toHaveLength(1);
  });
});
