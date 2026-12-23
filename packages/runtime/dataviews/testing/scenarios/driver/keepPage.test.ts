// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import keepPage from "./keepPage.js";

/** The first element some markup has under a selector, in its shadow root. */
const find = (markup: string, selector: string): HTMLElement => {
  const container = attachMarkup(`<div><template>${markup}</template></div>`);
  const found =
    container.firstElementChild?.shadowRoot?.querySelector<HTMLElement>(
      selector,
    );
  if (!found) throw new Error(`expected a ${selector}`);
  return found;
};

describe("keepPage", () => {
  it("fails where a link is followed, unless a handler keeps the click", () => {
    const link = find('<a href="?page=2"><b>Next</b></a>', "b");
    expect(() => keepPage(link, () => link.click())).toThrow(
      'the page was left for "?page=2"',
    );
    link.addEventListener("click", (event) => event.preventDefault());
    expect(() => keepPage(link, () => link.click())).not.toThrow();
  });

  it("fails where a handler stops the click and does not keep it", () => {
    const link = find('<a href="?page=2">Next</a>', "a");
    link.addEventListener("click", (event) => event.stopPropagation());
    expect(() => keepPage(link, () => link.click())).toThrow("left for");
  });

  it("lets a link open beside the page, by a key held", () => {
    const link = find('<a href="?page=2">Next</a>', "a");
    const press = () =>
      link.dispatchEvent(
        new MouseEvent("click", {
          composed: true,
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
    expect(() => keepPage(link, press)).not.toThrow();
    link.addEventListener("click", (event) => event.preventDefault());
    expect(() => keepPage(link, press)).toThrow(
      '"?page=2" was kept from opening beside the page',
    );
  });

  it("fails where a form is sent, unless a handler keeps it", () => {
    const button = find(
      '<form action="/machines"><button>Apply</button></form>',
      "button",
    );
    expect(() => keepPage(button, () => button.click())).toThrow(
      'the page was left for "/machines"',
    );
    button
      .closest("form")
      ?.addEventListener("submit", (event) => event.preventDefault());
    expect(() => keepPage(button, () => button.click())).not.toThrow();
  });

  it("fails where a form without an address is sent, to the page's own", () => {
    const button = find("<form><button>Apply</button></form>", "button");
    expect(() => keepPage(button, () => button.click())).toThrow(
      'the page was left for ""',
    );
  });

  it("lets a button press through", () => {
    const button = find('<button type="button">Save</button>', "button");
    expect(() => keepPage(button, () => button.click())).not.toThrow();
  });
});
