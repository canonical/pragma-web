import type { Root } from "hast";
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import MarkdownTree from "./MarkdownTree.svelte";

const apps: Record<string, unknown>[] = [];

afterEach(() => {
  for (const app of apps.splice(0)) {
    unmount(app);
  }
});

/** Draw a tree holding one element in the browser alone. */
function drawInBrowser(properties: Record<string, unknown>): HTMLElement {
  const target = document.createElement("div");
  const tree = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "span",
        properties,
        children: [{ type: "text", value: "kept" }],
      },
    ],
  } as Root;
  apps.push(mount(MarkdownTree, { target, props: { tree, sanitize: false } }));
  flushSync();
  return target;
}

describe("MarkdownTree in the browser", () => {
  it.each([
    ["innerHTML", "<img src=x onerror=alert(1)>"],
    ["outerHTML", "<img src=x onerror=alert(1)>"],
    ["innerText", "replaced"],
    ["textContent", "replaced"],
    ["outerText", 5],
  ])(
    "sets a %s property of a stored tree as an attribute, never as the DOM property",
    (name, value) => {
      const target = drawInBrowser({ [name]: value });

      expect(target.querySelector("img")).toBeNull();
      expect(target.querySelector("span")?.textContent).toBe("kept");
    },
  );
});
