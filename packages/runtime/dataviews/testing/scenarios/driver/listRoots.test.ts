// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import listRoots from "./listRoots.js";

describe("listRoots", () => {
  it("lists the page and each shadow root shown in it", () => {
    const page = attachMarkup(
      '<div id="a"><template><b></b></template></div><div hidden><template></template></div>',
    );
    expect(listRoots(page)).toEqual([
      page,
      page.querySelector("#a")?.shadowRoot,
    ]);
  });
});
