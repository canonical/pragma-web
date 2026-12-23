// @vitest-environment jsdom
import { describe, expect, it, onTestFinished } from "vitest";
import installLayoutStandIn from "./installLayoutStandIn.js";

/** Put markup on the page, removed as the test ends. */
const mount = (markup: string): Element => {
  const page = document.createElement("div");
  page.innerHTML = markup;
  document.body.append(page);
  onTestFinished(() => page.remove());
  const button = page.querySelector("button");
  if (button === null) throw new Error("the markup holds a button");
  return button;
};

describe("installLayoutStandIn", () => {
  it("gives one box to what is drawn, and none to what is not", () => {
    onTestFinished(installLayoutStandIn());
    const boxes = mount("<button>Shown</button>").getClientRects();
    expect(boxes).toHaveLength(1);
    expect(boxes.item(0)).toBe(boxes[0]);
    expect(boxes.item(1)).toBeNull();
    for (const markup of [
      "<p hidden><button>Hidden</button></p>",
      "<details><button>Folded</button></details>",
    ]) {
      expect(mount(markup).getClientRects()).toHaveLength(0);
    }
  });

  it("puts the platform's own back", () => {
    const original = Element.prototype.getClientRects;
    installLayoutStandIn()();
    expect(Element.prototype.getClientRects).toBe(original);
  });
});
