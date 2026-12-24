import { render } from "lit";
import { describe, expect, it } from "vitest";
import renderHiddenFields from "./renderHiddenFields.js";

describe("renderHiddenFields", () => {
  it("draws one hidden input for each parameter, in order", () => {
    const container = document.createElement("form");

    render(
      renderHiddenFields([
        { name: "page", value: "1" },
        { name: "size", value: "5" },
      ]),
      container,
    );

    expect(
      [...container.querySelectorAll("input")].map(({ type, name, value }) => [
        type,
        name,
        value,
      ]),
    ).toEqual([
      ["hidden", "page", "1"],
      ["hidden", "size", "5"],
    ]);
  });
});
