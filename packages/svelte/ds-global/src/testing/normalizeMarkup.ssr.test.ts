import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import GoldenCase from "./GoldenCase.fixtures.svelte";
import normalizeMarkup from "./normalizeMarkup.js";

const { window } = render(GoldenCase, {
  props: { component: "Tooltip", props: {} },
});

/** Parses markup into a detached container, as the parity test does. */
const parseMarkup = (markup: string): Element => {
  const containerElement = window.document.createElement("div");
  containerElement.innerHTML = markup;
  return containerElement;
};

describe("normalizeMarkup", () => {
  it("drops comments and sorts attributes", () => {
    expect(
      normalizeMarkup(parseMarkup('<!-- note --><p title="t" class="c">x</p>')),
    ).toBe('<p class="c" title="t">x</p>');
  });

  it("collapses whitespace-only text to one space", () => {
    expect(normalizeMarkup(parseMarkup("<b>a</b>  \n  <b>b</b>"))).toBe(
      "<b>a</b> <b>b</b>",
    );
  });

  it("respells style declarations", () => {
    expect(
      normalizeMarkup(parseMarkup('<p style="color : red ; z-index:3;"></p>')),
    ).toBe('<p style="color:red;z-index:3"></p>');
  });

  it("replaces generated ids and their references by order of appearance", () => {
    expect(
      normalizeMarkup(
        parseMarkup(
          '<label for="_R_0_">a</label><input id="_R_0_" aria-describedby="_R_1_ _R_0_">',
        ),
      ),
    ).toBe(
      '<label for="id1">a</label><input aria-describedby="id2 id1" id="id1"></input>',
    );
  });

  it("replaces local id references in href and url()", () => {
    expect(
      normalizeMarkup(
        parseMarkup(
          '<svg><symbol id="s1-user"></symbol><use href="#s1-user"></use><rect mask="url(#s1-user)"></rect></svg>',
        ),
      ),
    ).toBe(
      '<svg><symbol id="id1"></symbol><use href="#id1"></use><rect mask="url(#id1)"></rect></svg>',
    );
  });

  it("keeps external references and other attributes as they are", () => {
    expect(
      normalizeMarkup(parseMarkup('<a href="/page" data-x="url(x)">x</a>')),
    ).toBe('<a data-x="url(x)" href="/page">x</a>');
  });
});
