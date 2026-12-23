// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import listFlatChildren from "./listFlatChildren.js";

/** The text of what stands inside the first element of some markup. */
const readChildren = (markup: string, selector = "div"): readonly string[] => {
  const host = attachMarkup(markup).querySelector("div");
  const node =
    selector === "div" ? host : host?.shadowRoot?.querySelector(selector);
  if (!node) throw new Error(`expected a ${selector}`);
  return listFlatChildren(node).map(({ textContent }) => textContent ?? "");
};

describe("listFlatChildren", () => {
  it("lists an element's own children", () => {
    expect(readChildren("<div><b>a</b>b</div>")).toEqual(["a", "b"]);
  });

  it("enters a host's shadow root in place of its children", () => {
    expect(
      readChildren("<div>own<template><b>shadow</b></template></div>"),
    ).toEqual(["shadow"]);
  });

  it("takes what a slot was given, and its fallback where nothing was", () => {
    const slot = "<template><slot>fallback</slot></template>";
    expect(readChildren(`<div><b>given</b>${slot}</div>`, "slot")).toEqual([
      "given",
    ]);
    expect(readChildren(`<div>${slot}</div>`, "slot")).toEqual(["fallback"]);
  });
});
