import type { MarkdownRoot } from "@canonical/markdown-core";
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
        tagName: "p",
        properties,
        children: [{ type: "text", value: "kept" }],
      },
    ],
  } as MarkdownRoot;
  apps.push(mount(MarkdownTree, { target, props: { tree } }));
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
  ])("draws no %s property of a stored tree", (name, value) => {
    const target = drawInBrowser({ [name]: value });

    expect(target.querySelector("img")).toBeNull();
    expect(target.querySelector("p")?.textContent).toBe("kept");
  });
});
