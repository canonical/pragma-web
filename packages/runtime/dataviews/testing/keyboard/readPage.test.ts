// @vitest-environment jsdom
import type { Locator, Page } from "playwright/test";
import { afterEach, describe, expect, it } from "vitest";
import readPage from "./readPage.js";

/** A page that evaluates here, as a browser evaluates what it is sent. */
const page = {
  goto: async () => null,
  evaluate: async (run: (sent: unknown) => unknown, sent: unknown) =>
    run(JSON.parse(JSON.stringify(sent))),
} as unknown as Page;

/** A locator of one element, which hands the code that element first. */
const locate = (element: Element): Locator =>
  ({
    evaluate: async (
      run: (element: Element, sent: unknown) => unknown,
      sent: unknown,
    ) => run(element, JSON.parse(JSON.stringify(sent))),
  }) as unknown as Locator;

describe("readPage", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("runs a walk's code in the page with the readers of the composed tree, and what it is given", async () => {
    document.body.innerHTML = `<section id="host"></section>`;
    document
      .querySelector("#host")
      ?.attachShadow({ mode: "open" })
      .append(Object.assign(document.createElement("button"), { id: "in" }));

    const found = await readPage(
      page,
      (tree, { selector }) => tree.query(selector)?.id ?? null,
      { selector: "button" },
    );

    expect(found).toBe("in");
  });

  it("hands the code a locator's element, and waits for what the code awaits", async () => {
    document.body.innerHTML = `<p class="outer"><b id="inner">text</b></p>`;
    const inner = document.querySelector("#inner") as HTMLElement;

    const answered = await readPage(
      locate(inner),
      async (tree, suffix, element) =>
        `${tree.closest(element, ".outer")?.localName}${suffix}`,
      "!",
    );

    expect(answered).toBe("p!");
  });
});
