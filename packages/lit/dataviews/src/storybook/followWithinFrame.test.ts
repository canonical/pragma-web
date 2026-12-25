import { describe, expect, it, vi } from "vitest";
import followWithinFrame from "./followWithinFrame.js";

/** A page whose link and form stand in a shadow root, as a server's do. */
const drawPage = (markup: string) => {
  const page = document.implementation.createHTMLDocument();
  const host = page.body.appendChild(page.createElement("div"));
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = markup;
  const follow = vi.fn();
  followWithinFrame(page, follow);
  return { root, follow };
};

const press = (element: Element | null, init: MouseEventInit = {}): Event => {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  element?.dispatchEvent(event);
  return event;
};

describe("followWithinFrame", () => {
  it("hands over the query of the link a press landed in", () => {
    const { root, follow } = drawPage(
      '<a href="http://example.test/machines?status=ready&q=web"><b>ready</b></a>',
    );
    const event = press(root.querySelector("b"));
    expect(event.defaultPrevented).toBe(true);
    expect(follow.mock.calls).toEqual([["status=ready&q=web"]]);
  });

  it("leaves a place in the page and a modified press to the browser", () => {
    const { root, follow } = drawPage(
      '<a id="place" href="#rows">Rows</a><a id="page" href="?q=web">web</a>',
    );
    const events = [
      press(root.querySelector("#place")),
      press(root.querySelector("#page"), { ctrlKey: true }),
    ];
    expect(events.map((event) => event.defaultPrevented)).toEqual([
      false,
      false,
    ]);
    expect(follow).not.toHaveBeenCalled();
  });

  it("hands over the fields of a form sent in a shadow root", () => {
    const { root, follow } = drawPage(
      `<form><input name="q" value="web"><input type="checkbox" name="status"
        value="ready" checked><input type="checkbox" name="status"
        value="broken"></form>`,
    );
    const event = new Event("submit", { bubbles: true, cancelable: true });
    root.querySelector("form")?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(follow.mock.calls).toEqual([["q=web&status=ready"]]);
  });
});
