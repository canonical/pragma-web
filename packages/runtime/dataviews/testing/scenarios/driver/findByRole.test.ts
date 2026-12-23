// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import findByRole from "./findByRole.js";

describe("findByRole", () => {
  it("finds each control with its name and description, in shadow roots too", () => {
    const page = attachMarkup(`
      <button aria-describedby="why">Save</button><i id="why">No change</i>
      <button hidden>Gone</button>
      <details><summary>More</summary><button>Closed</button></details>
      <div><template><button aria-label="Next page">1</button></template></div>
    `);
    expect(
      findByRole(page, "button").map(({ name, description }) => [
        name,
        description,
      ]),
    ).toEqual([
      ["Save", "No change"],
      ["Next page", ""],
    ]);
  });

  it("finds a disclosure by its summary, and the search landmark", () => {
    const page = attachMarkup(
      "<details><summary>More</summary></details><search></search>",
    );
    expect(findByRole(page, "summary")).toMatchObject([{ name: "More" }]);
    expect(findByRole(page, "search")).toMatchObject([{ name: "" }]);
  });
});
