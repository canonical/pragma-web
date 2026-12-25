// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { flushSync, mount, unmount } from "svelte";
import { expect, it, vi } from "vitest";
import ServedBar from "./bar/ServedBar.svelte";
import ServerDrawing from "./ServerDrawing.svelte";

// Vitest empties a stylesheet it imports, so the import of this one puts the
// sheet's own text in the document.
vi.mock("./noScripts.css", () => {
  const sheet = document.createElement("style");
  sheet.textContent = readFileSync(
    path.resolve("src/storybook/noScripts.css"),
    "utf8",
  );
  document.head.append(sheet);
  return {};
});

it("hides the controls that need scripts", () => {
  const drawing = mount(ServerDrawing, {
    target: document.body,
    props: {
      page: ServedBar,
      props: { href: "https://example.test/machines?memory__gte=8+GiB" },
    },
  });
  flushSync();

  const clears = document.querySelectorAll(
    ".data-views-filters-bound > .clear",
  );
  // One in the disclosure, and one in the narrow form's sheet.
  expect(clears).toHaveLength(2);
  for (const clear of clears) {
    expect(getComputedStyle(clear).display).toBe("none");
  }
  void unmount(drawing);
});
