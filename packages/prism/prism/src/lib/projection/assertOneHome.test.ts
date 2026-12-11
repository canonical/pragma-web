import { describe, expect, it } from "vitest";
import assertOneHome from "./assertOneHome.js";

const IRI = "https://ds.canonical.com/Component";

describe("assertOneHome", () => {
  it("accepts a class with one home, by either name", () => {
    expect(() =>
      assertOneHome(new Map([[IRI, "components"]]), IRI, "ds:Component"),
    ).not.toThrow();
    expect(() =>
      assertOneHome(
        new Map([
          [IRI, "components"],
          ["ds:Component", "components"],
        ]),
        IRI,
        "ds:Component",
      ),
    ).not.toThrow();
  });

  it("refuses a class claimed by its IRI on one route and its compact name on another", () => {
    expect(() =>
      assertOneHome(
        new Map([
          [IRI, "byIri"],
          ["ds:Component", "byName"],
        ]),
        IRI,
        "ds:Component",
      ),
    ).toThrow(
      'class "ds:Component" is claimed by both "byName" and "byIri", once by its IRI',
    );
  });
});
