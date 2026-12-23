// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import listFlat from "./listFlat.js";

describe("listFlat", () => {
  it("lists what is drawn, in the order it is drawn", () => {
    const part = document.createElement("div");
    part.innerHTML = "<section><b></b></section><p></p>";
    const section = part.querySelector("section");
    if (section === null) throw new Error("the part holds a section");
    section.attachShadow({ mode: "open" }).innerHTML = "<i></i><slot></slot>";
    expect([...listFlat(part)].map(({ localName }) => localName)).toEqual([
      "section",
      "i",
      "slot",
      "b",
      "p",
    ]);
  });
});
