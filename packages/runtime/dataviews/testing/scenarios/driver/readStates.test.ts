// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import readStates from "./readStates.js";

const read = (markup: string) =>
  readStates(attachMarkup(markup).firstElementChild as HTMLElement);

describe("readStates", () => {
  it("reads what ARIA says, and leaves out what it does not", () => {
    const states = read(
      '<div role="separator" tabindex="0" aria-valuemin="50" aria-valuetext="84 pixels" aria-expanded="false" aria-sort="ascending" aria-disabled="true"></div>',
    );
    expect(states).toMatchObject({
      valueMin: 50,
      valueText: "84 pixels",
      expanded: false,
      sort: "ascending",
      disabled: true,
      tabStop: true,
      focused: false,
    });
    expect(states).toHaveProperty("valueMax", undefined);
  });

  it.each([
    ['<input value="web" readonly>', { value: "web", readonly: true }],
    ['<input type="checkbox" checked>', { checked: true }],
    [
      '<input type="radio" disabled>',
      { checked: false, disabled: true, tabStop: false },
    ],
    [
      "<select><option>name is<option selected>name contains</select>",
      { value: "name contains", options: ["name is", "name contains"] },
    ],
    ["<dialog open></dialog>", { open: true }],
    ['<a href="?page=2">Next</a>', { href: "?page=2", text: "Next" }],
  ])("reads the native states of %s", (markup, states) => {
    expect(read(markup)).toMatchObject(states);
  });

  it("reads the text a slot was given", () => {
    const host = attachMarkup(
      "<div>2 records<template><p><slot></slot></p></template></div>",
    ).firstElementChild;
    const status = host?.shadowRoot?.querySelector("p");
    if (!status) throw new Error("expected a paragraph");
    expect(readStates(status)).toHaveProperty("text", "2 records");
  });

  it("reads a box neither ticked nor clear as mixed", () => {
    const box = attachMarkup('<input type="checkbox">')
      .firstElementChild as HTMLInputElement;
    box.indeterminate = true;
    box.focus();
    expect(readStates(box)).toMatchObject({ checked: "mixed", focused: true });
  });
});
