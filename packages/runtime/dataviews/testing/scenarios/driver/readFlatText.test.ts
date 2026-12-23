// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import readFlatText from "./readFlatText.js";

describe("readFlatText", () => {
  it("reads what is drawn in a slot and in a shadow root, and no fallback", () => {
    const page = attachMarkup(
      "<div>2<!-- c --> records<template><style>b{}</style><b><slot>none</slot> selected</b></template></div>",
    );
    expect(readFlatText(page)).toBe("2 records selected");
  });
});
