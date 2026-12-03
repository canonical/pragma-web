import * as globalComponents from "@canonical/svelte-ds-global";
import { render } from "@canonical/svelte-ssr-test";
import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import Field from "../../lib/pattern/Field/Field.svelte";
import { goldenCases } from "../fixtures.goldenCases.js";
import { reactGolden } from "../fixtures.reactGolden.js";
import normalizeMarkup from "../normalizeMarkup.js";

/** React prop names that Svelte spells as the native attribute. */
const SVELTE_PROP_NAMES: Record<string, string> = {
  autoComplete: "autocomplete",
};

/** Maps a golden case to the props of the Svelte Field. */
function createSvelteProps(key: string) {
  const { props, error, value } = goldenCases[key];
  return Object.fromEntries([
    ...Object.entries(props).map(([name, propValue]) => [
      SVELTE_PROP_NAMES[name] ?? name,
      propValue,
    ]),
    ...(error ? [["error", error]] : []),
    ...(value === undefined ? [] : [["value", value]]),
  ]);
}

const caseKeys = Object.keys(goldenCases);

/** `"success-fill"` → the generated `SuccessFillIcon` of the Svelte package. */
function findGlyph(icon: string): Component {
  const name = `${icon
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")}Icon`;
  return (globalComponents as unknown as Record<string, Component>)[name];
}

/**
 * The documented difference from React, applied to React's markup: React
 * references each icon from its sprite file (`<use href="/icons/x.svg#x">`),
 * while Svelte draws the glyph inline, stamped as a symbol, and the Spinner is
 * an icon (`ds icon spinner`). The symbol is taken from the server rendering
 * of the Svelte icon component.
 */
function inlineIcons(root: Element) {
  const useElements = root.querySelectorAll('svg > use[href^="/icons/"]');
  for (const [index, useElement] of [...useElements].entries()) {
    const svgElement = useElement.parentElement as Element;
    const icon = (useElement.getAttribute("href") as string).replace(
      /^\/icons\/([\w-]+)\.svg#.*$/,
      "$1",
    );
    const symbolElement = render(findGlyph(icon)).container.querySelector(
      "symbol",
    );
    if (!symbolElement) throw new Error(`no Svelte icon component for ${icon}`);
    // Every Svelte instance outside a provider stamps its own symbol, so
    // each React icon gets an id of its own, its internal ids included.
    const id = `react${index}-${icon}`;
    useElement.setAttribute("href", `#${id}`);
    useElement.insertAdjacentHTML(
      "beforebegin",
      symbolElement.outerHTML.replaceAll(symbolElement.id, id),
    );
    if (svgElement.getAttribute("class") === "ds spinner")
      svgElement.setAttribute("class", "ds icon spinner");
  }
}

describe("React markup parity", () => {
  const { window } = render(Field, {
    props: { inputType: "text", name: "probe" },
  });

  it.each(caseKeys)("renders the %s markup", (key) => {
    const svelte = render(Field, {
      // biome-ignore lint/suspicious/noExplicitAny: golden props are data
      props: createSvelteProps(key) as any,
    });
    const react = window.document.createElement("div");
    react.innerHTML = reactGolden[key];
    inlineIcons(react);
    expect(normalizeMarkup(svelte.container)).toBe(normalizeMarkup(react));
  });

  it("covers every shipped input type", () => {
    const covered = new Set(
      Object.values(goldenCases).map(({ props }) => props.inputType),
    );
    expect([...covered].sort()).toEqual(
      [
        "checkbox",
        "choices",
        "color",
        "combobox",
        "date",
        "datetime",
        "email",
        "file",
        "hidden",
        "number",
        "password",
        "phone",
        "range",
        "rating",
        "rich-choices",
        "select",
        "switch",
        "tel",
        "text",
        "textarea",
        "time",
        "url",
      ].sort(),
    );
  });

  it("has a captured React rendering for every case", () => {
    expect(Object.keys(reactGolden).sort()).toEqual(
      Object.keys(goldenCases).sort(),
    );
  });
});
