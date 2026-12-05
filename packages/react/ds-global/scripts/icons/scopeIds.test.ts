import { describe, expect, it } from "vitest";
import scopeIds from "./scopeIds.js";

describe("scopeIds", () => {
  it("drops the id that names the icon", () => {
    expect(scopeIds("box", '<g id="box"><path d="M0 0"/></g>')).toEqual({
      content: '<g><path d="M0 0"/></g>',
      hasInternalIds: false,
    });
  });

  it("prefixes every other id and its references", () => {
    expect(
      scopeIds(
        "box",
        '<g id="box" mask="url(#cut)"><use href="#cut"/></g><mask id="cut"></mask>',
      ),
    ).toEqual({
      content:
        '<g mask="url(#{id}-cut)"><use href="#{id}-cut"/></g><mask id="{id}-cut"></mask>',
      hasInternalIds: true,
    });
  });
});
