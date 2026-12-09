/** The catalog's hide rules, over plain structure facts. */

import { describe, expect, it } from "vitest";
import { hiddenFromCatalog, namedPartsOf } from "./catalogVisibility.js";

const entry = (
  curie: string,
  { subs = [] as string[], inherits = false } = {},
) => ({
  uri: `https://ds.canonical.com/${curie.slice(3)}`,
  curie,
  subcomponentUris: subs,
  inherits,
});

describe("hiddenFromCatalog", () => {
  it("hides subcomponents, named parts and family members, and nothing else", () => {
    const snippet = entry("ds:global.component.code_snippet");
    const content = entry("ds:global.component.code_snippet-content");
    const orphanPart = entry("ds:global.component.missing_parent-part");
    const iconButton = entry("ds:global.component.icon_button", {
      inherits: true,
    });
    const listed = entry("ds:global.component.listed");
    const card = entry("ds:global.component.card", { subs: [listed.uri] });
    const hidden = hiddenFromCatalog([
      snippet,
      content,
      orphanPart,
      iconButton,
      listed,
      card,
    ]);
    expect(Object.fromEntries(hidden)).toEqual({
      [content.uri]: "named-part",
      [iconButton.uri]: "specializes",
      [listed.uri]: "subcomponent",
    });
  });
});

describe("namedPartsOf", () => {
  it("finds the entries the part convention names under a parent", () => {
    const snippet = entry("ds:global.component.code_snippet");
    const header = entry("ds:global.component.code_snippet-header");
    const other = entry("ds:global.component.code_snippet_with_copy_button");
    expect(
      namedPartsOf(snippet.curie, [snippet, header, other]).map(
        (part) => part.curie,
      ),
    ).toEqual([header.curie]);
  });
});
