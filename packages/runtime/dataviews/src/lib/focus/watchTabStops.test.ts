// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import watchTabStops from "./watchTabStops.js";

/** A cell holding the given markup. */
const createCell = (markup: string): HTMLElement => {
  const cell = document.createElement("td");
  cell.innerHTML = markup;
  return cell;
};

const measure = (cell: Element): boolean | undefined => {
  const tell = vi.fn<(hasTabStop: boolean) => void>();
  watchTabStops(cell, tell)();
  return tell.mock.lastCall?.[0];
};

describe("watchTabStops", () => {
  it.each([
    '<a href="/m-1">alpha</a>',
    '<map name="m"><area href="/m-1" alt="alpha"></map>',
    "<button>Sort</button>",
    "<input type='checkbox'>",
    "<select></select>",
    "<textarea></textarea>",
    "<details><summary>More</summary></details>",
    '<iframe title="Preview"></iframe>',
    '<embed src="/m-1.svg">',
    '<object data="/m-1.svg"></object>',
    "<audio controls></audio>",
    "<video controls></video>",
    '<div contenteditable="true">Note</div>',
    "<div contenteditable>Note</div>",
    '<span tabindex="0">Handle</span>',
    "<details><summary>More</summary><summary>Again</summary></details>",
    '<details open><summary>More</summary><a href="/m-1">alpha</a></details>',
    '<details><summary tabindex="-1">More <a href="/m-1">alpha</a></summary></details>',
  ])("finds %s", (markup) => {
    expect(measure(createCell(markup))).toBe(true);
  });

  it.each([
    "<a>alpha</a>",
    "<button disabled>Sort</button>",
    "<input type='checkbox' disabled>",
    "<input type='hidden'>",
    "<area alt='alpha'>",
    "<audio></audio>",
    "<video></video>",
    '<div contenteditable="false">Note</div>',
    '<span tabindex="-1">Item</span>',
    '<span tabindex="-2">Item</span>',
    '<a href="/m-1" tabindex="-1">alpha</a>',
    '<button tabindex="-1">Sort</button>',
    '<button disabled tabindex="0">Sort</button>',
    '<span class="handle-slot" aria-hidden="true"></span>',
    '<span hidden><a href="/m-1">alpha</a></span>',
    "<div inert><button>Sort</button></div>",
    "<summary>More</summary>",
    "<details><div><summary>More</summary></div></details>",
    '<details><a href="/m-1">alpha</a></details>',
    '<details><summary tabindex="-1">More</summary><details open><summary>Again</summary></details></details>',
    '<details><summary tabindex="-1">More</summary><details><summary><a href="/m-1">alpha</a></summary></details></details>',
  ])("passes over %s", (markup) => {
    expect(measure(createCell(markup))).toBe(false);
  });

  it("passes over the part itself", () => {
    const cell = createCell("alpha");
    cell.tabIndex = 0;
    expect(measure(cell)).toBe(false);
  });

  it("finds one in a shadow root", () => {
    const cell = createCell("<div></div>");
    cell.firstElementChild
      ?.attachShadow({ mode: "open" })
      .append(document.createElement("button"));
    expect(measure(cell)).toBe(true);
  });

  it("judges what a slot draws by the slot, not by where it stands", () => {
    const cell = createCell("<div><button>Sort</button></div>");
    const root = cell.firstElementChild?.attachShadow({ mode: "open" });
    if (root === undefined) throw new Error("the cell holds a host");
    // No slot: the host's own children are not drawn.
    expect(measure(cell)).toBe(false);
    root.innerHTML = "<slot><a href='/m-1'>Without content</a></slot>";
    expect(measure(cell)).toBe(true);
    cell.querySelector("button")?.setAttribute("disabled", "");
    expect(measure(cell)).toBe(false);
    cell.firstElementChild?.replaceChildren();
    expect(measure(cell)).toBe(true);
    root.querySelector("slot")?.setAttribute("hidden", "");
    expect(measure(cell)).toBe(false);
  });

  it("looks past a match that is hidden", () => {
    expect(
      measure(
        createCell("<p hidden><button>One</button></p><button>Two</button>"),
      ),
    ).toBe(true);
  });

  it("tells each change until stopped", async () => {
    const cell = createCell("<button disabled>Sort</button>");
    const tell = vi.fn<(hasTabStop: boolean) => void>();
    const stop = watchTabStops(cell, tell);
    cell.querySelector("button")?.removeAttribute("disabled");
    await vi.waitFor(() => expect(tell).toHaveBeenLastCalledWith(true));
    stop();
    cell.replaceChildren();
    await Promise.resolve();
    expect(tell).toHaveBeenCalledTimes(2);
  });
});
