import { attachMarkup } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import focusFirstControl from "./focusFirstControl.js";

describe("focusFirstControl", () => {
  it.each([
    {
      case: "the first control Tab reaches",
      content: `<input type="hidden" /><button disabled>No</button>
        <a href="#x" tabindex="-1">No</a><input id="first" /><button>Go</button>`,
    },
    {
      case: "the first outside what is hidden or inert",
      content: `<div hidden><input /></div><div inert><input /></div>
        <button id="first">Go</button>`,
    },
  ])("gives the focus to $case", ({ content }) => {
    const page = attachMarkup(`<div tabindex="-1">${content}</div>`);
    const panel = page.querySelector<HTMLElement>("div");
    if (panel === null) throw new Error("expected the panel");

    focusFirstControl(panel);

    expect(document.activeElement?.id).toBe("first");
    page.remove();
  });

  it("gives the focus to the panel where none of its controls takes it", () => {
    const page = attachMarkup(
      `<div tabindex="-1"><p>None</p><button disabled>No</button></div>`,
    );
    const panel = page.querySelector<HTMLElement>("div");
    if (panel === null) throw new Error("expected the panel");

    focusFirstControl(panel);

    expect(document.activeElement).toBe(panel);
    page.remove();
  });
});
