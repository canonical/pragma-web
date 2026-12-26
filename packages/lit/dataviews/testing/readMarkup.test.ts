import { describe, expect, it } from "vitest";
import readMarkup from "./readMarkup.js";

const parse = (markup: string): HTMLElement => {
  const container = document.createElement("div");
  container.innerHTML = markup;
  return container;
};

describe("readMarkup", () => {
  it("spells elements, their attributes in one order, and their text, without comments or styles", () => {
    expect(
      readMarkup(
        parse(
          '<style>p{}</style><p id="a" class="b"><!--mark-->Hello<b>you</b></p>',
        ),
      ),
    ).toBe('<p class="b" id="a">\n  "Hello"\n  <b>\n    "you"');
  });

  it("spells a control by what it shows, as a property or as an attribute", () => {
    const set = parse('<input type="checkbox">');
    const box = set.querySelector("input");
    if (box !== null) box.checked = true;

    expect(readMarkup(set)).toBe(
      readMarkup(parse('<input type="checkbox" checked>')),
    );
  });

  it("leaves out the text of a field, which a property holds, and keeps what a hidden one submits", () => {
    expect(readMarkup(parse('<input type="search" value="typed">'))).toBe(
      readMarkup(parse('<input type="search">')),
    );
    expect(readMarkup(parse('<input type="hidden" value="1">'))).toContain(
      'value="1"',
    );
  });

  it.each([
    "<details><summary>More</summary></details>",
    "<dialog>More</dialog>",
  ])("leaves out whether %s is open, which its reader decides", (markup) => {
    expect(readMarkup(parse(markup.replace(">", " open>")))).toBe(
      readMarkup(parse(markup)),
    );
  });

  it("reads through a shadow root, and tells two pages apart by one attribute", () => {
    const host = parse("<section></section>");
    host
      .querySelector("section")
      ?.attachShadow({ mode: "open" })
      .append(parse('<a href="/one">One</a>').firstChild as Node);

    expect(readMarkup(host)).toContain('<a href="/one">');
    expect(readMarkup(parse('<a href="/one">One</a>'))).not.toBe(
      readMarkup(parse('<a href="/two">One</a>')),
    );
  });

  it("spells only the light tree of an element whose shadow root is spelled apart", () => {
    const host = parse("<section><b>light</b></section>");
    const section = host.querySelector("section");
    section?.attachShadow({ mode: "open" }).append("shadow");

    expect(readMarkup(host)).toContain('"shadow"');
    expect(readMarkup(host, (element) => element === section)).toBe(
      '<section>\n  <b>\n    "light"',
    );
  });
});
