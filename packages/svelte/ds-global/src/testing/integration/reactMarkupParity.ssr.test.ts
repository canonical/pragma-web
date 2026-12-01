import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import { goldenCases } from "../fixtures.goldenCases.js";
import { reactGolden } from "../fixtures.reactGolden.js";
import GoldenCase from "../GoldenCase.fixtures.svelte";
import normalizeMarkup from "../normalizeMarkup.js";

/** React prop names that Svelte spells differently. */
const SVELTE_PROP_NAMES: Record<string, string> = {
  className: "class",
  targetElementClassName: "targetElementClass",
  messageElementClassName: "messageElementClass",
};

/** `{ zIndex: 3 }` → `"z-index: 3"`: Svelte takes style strings. */
const toStyleString = (style: Record<string, unknown>): string =>
  Object.entries(style)
    .map(
      ([name, value]) =>
        `${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value}`,
    )
    .join("; ");

/** Maps the React props of a golden case to the Svelte props. */
function createSvelteProps(props: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(props).map(([name, value]) => [
      SVELTE_PROP_NAMES[name] ?? name,
      name.endsWith("tyle") && typeof value === "object"
        ? toStyleString(value as Record<string, unknown>)
        : value,
    ]),
  );
}

describe("React markup parity", () => {
  const { window } = render(GoldenCase, {
    props: { component: "Tooltip", props: {} },
  });

  it.each(Object.keys(goldenCases))("renders the %s markup", (key) => {
    const { component, props, icon } = goldenCases[key];
    const svelte = render(GoldenCase, {
      props: { component, props: createSvelteProps(props), icon },
    });
    const react = window.document.createElement("div");
    react.innerHTML = reactGolden[key];
    expect(normalizeMarkup(svelte.container)).toBe(normalizeMarkup(react));
  });

  it("has a captured React rendering for every case", () => {
    expect(Object.keys(reactGolden).sort()).toEqual(
      Object.keys(goldenCases).sort(),
    );
  });
});
