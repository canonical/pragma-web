// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import findControl from "./findControl.js";

const createPart = (): HTMLElement => {
  const part = document.createElement("section");
  part.dataset["control"] = "panel";
  part.tabIndex = -1;
  part.innerHTML = `
    <button data-control='a"b:up' disabled>Up</button>
    <button data-control='a"b:remove'>Remove</button>
    <div data-control="heading"><span>No control</span><a href="?s">Name</a></div>
    <div data-control="host"></div>
    <div data-control="bare">Nothing to focus</div>`;
  const inner = document.createElement("input");
  part
    .querySelector('[data-control="host"]')
    ?.attachShadow({ mode: "open" })
    .append(inner);
  return part;
};

describe("findControl", () => {
  it("finds the first that is there and enabled, the part's own id too", () => {
    const part = createPart();
    expect(
      findControl(part, ['a"b:up', "gone", 'a"b:remove', "panel"])?.textContent,
    ).toBe("Remove");
    expect(findControl(part, ["gone", "panel"])).toBe(part);
  });

  it("finds the first control inside what carries the id, in a shadow root too", () => {
    const part = createPart();
    expect(findControl(part, ["bare", "heading"])?.localName).toBe("a");
    expect(findControl(part, ["host"])?.localName).toBe("input");
  });

  it("prefers what Tab reaches inside what carries the id", () => {
    const part = createPart();
    part.innerHTML = `
      <fieldset data-control="choices">
        <input type="radio" value="any" tabindex="-1">
        <input type="radio" value="set" checked>
      </fieldset>
      <p data-control="items"><button tabindex="-1">Item</button></p>`;
    expect(findControl(part, ["choices"])).toHaveProperty("value", "set");
    // Nothing there for Tab: the first a script can focus.
    expect(findControl(part, ["items"])?.textContent).toBe("Item");
  });

  it("finds none where nothing named takes focus", () => {
    expect(findControl(createPart(), ["bare", "gone"])).toBeUndefined();
  });
});
