// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  type GoldenPage,
  loadServerPage,
  reactGolden,
  spellMarkup,
} from "../../../testing/index.js";

describe("a server sends the page React's sends", () => {
  it.each(Object.keys(reactGolden) as GoldenPage[])("%s", async (name) => {
    const render = await loadServerPage("renderGoldenPage");

    expect(spellMarkup(render(name))).toBe(spellMarkup(reactGolden[name]));
  });
});
