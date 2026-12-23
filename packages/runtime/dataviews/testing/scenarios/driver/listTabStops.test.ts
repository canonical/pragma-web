// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import listTabStops from "./listTabStops.js";

/** The names of the stops in some markup, in order. */
const listStops = (markup: string): readonly (string | null)[] =>
  listTabStops(attachMarkup(markup)).map((stop) => stop.ariaLabel);

describe("listTabStops", () => {
  it("enters each shadow root where its host stands, one inside another too", () => {
    expect(
      listStops(`
        <button aria-label="1"></button>
        <div><template>
          <button aria-label="2"></button>
          <div><template><button aria-label="3"></button></template></div>
          <slot></slot>
          <button aria-label="5"></button>
        </template><button aria-label="4"></button></div>
        <button aria-label="6"></button>
      `),
    ).toEqual(["1", "2", "3", "4", "5", "6"]);
  });

  it("passes over what cannot take the focus or is not shown", () => {
    expect(
      listStops(`
        <button aria-label="disabled" disabled></button>
        <button aria-label="roving" tabindex="-1"></button>
        <div hidden><button aria-label="hidden"></button></div>
        <details aria-label="closed"><summary aria-label="summary"></summary>
          <button aria-label="inside"></button></details>
        <div hidden><template><button aria-label="hidden host"></button></template></div>
        <div><button aria-label="without a slot"></button><template></template></div>
        <p></p>
      `),
    ).toEqual(["summary"]);
  });
});
