// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import listFlatChildren from "./listFlatChildren.js";

const build = (markup: string): Element => {
  const element = document.createElement("div");
  element.innerHTML = markup;
  return element;
};

const listNames = (element: Element): readonly string[] =>
  listFlatChildren(element).map(({ localName }) => localName);

describe("listFlatChildren", () => {
  it("lists an element's children", () => {
    expect(listNames(build("<p></p><b></b>"))).toEqual(["p", "b"]);
  });

  it("lists a host's shadow root, and a slot's elements or its fallback", () => {
    const host = build("<b></b>");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = "<slot></slot><slot name='end'><i></i></slot>";
    expect(listNames(host)).toEqual(["slot", "slot"]);
    const [taken, empty] = listFlatChildren(host);
    expect(taken && listNames(taken)).toEqual(["b"]);
    expect(empty && listNames(empty)).toEqual(["i"]);
  });
});
