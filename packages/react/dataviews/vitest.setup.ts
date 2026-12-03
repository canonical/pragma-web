import "@testing-library/jest-dom/vitest";
import { beforeAll } from "vitest";
import loadDeferredParts from "./testing/loadDeferredParts.js";
import standInDialogs from "./testing/standInDialogs.js";

/** jsdom has no ResizeObserver; tests that measure stub their own. */
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class implements ResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  };
}

standInDialogs();

// Every part loaded after hydration draws at once, as from a warm cache; a
// test of the pre-load state takes `holdDeferredParts`.
beforeAll(loadDeferredParts);

// jsdom lays nothing out, so it has no scrollIntoView for a menu's focus move
// to call. A suite on the node environment has no Element.
if (typeof Element !== "undefined") {
  Element.prototype.scrollIntoView = () => {};
}

// jsdom builds `<search>` as an HTMLUnknownElement, which React warns about;
// the element's interface is HTMLElement, as browsers build it.
if (typeof Document !== "undefined") {
  const { createElement } = Document.prototype;
  Document.prototype.createElement = function createKnownElement(
    this: Document,
    tagName: string,
    options?: ElementCreationOptions,
  ): HTMLElement {
    const element = createElement.call(this, tagName, options);
    if (
      element instanceof HTMLUnknownElement &&
      element.localName === "search"
    ) {
      Object.setPrototypeOf(element, HTMLElement.prototype);
    }
    return element;
  } as Document["createElement"];
}
