/**
 * A server render draws its no-JS markup only over an adapter that spells
 * hrefs. Over request navigation, the search, the filters and the
 * pagination are GET forms with named controls and a submit, and the
 * header sort and the page controls are links. Under memory, the default,
 * the same controls show the same state, inert: no href, no submit, no
 * name, and the `scripted` class, until the page hydrates.
 */

import {
  createArraySource,
  createDataViewsProvider,
  createMemoryNavigation,
  createRequestNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import { machines } from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildFleet,
  MachineComposition,
  SERVER_RENDER_HREF,
} from "../../../testing/index.js";

/** The query the server stands on, as parameter text. */
const QUERY = new URL(SERVER_RENDER_HREF, "https://example.test").search;

/** The composition rendered on the server over an adapter. */
const renderOver = (navigation: NavigationAdapter): string => {
  const provider = createDataViewsProvider({
    collection: machines,
    source: createArraySource({
      rows: buildFleet(130),
      collection: machines,
      searchFields: ["name"],
    }),
    navigation,
  });
  provider.refresh();
  return renderToString(<MachineComposition provider={provider} />);
};

/** Every opening tag of an element, by its name. */
const listTags = (markup: string, element: string): readonly string[] =>
  markup.match(new RegExp(`<${element}\\b[^>]*>`, "g")) ?? [];

/** Whether a tag carries a class. */
const hasClass = (tag: string, name: string): boolean =>
  new RegExp(`class="(?:[^"]* )?${name}(?: [^"]*)?"`).test(tag);

/** What every render shows of the state: the search, the status, the page. */
const expectTheState = (markup: string): void => {
  expect(markup).toMatch(/<input[^>]*type="search"[^>]*value=""/);
  expect(markup).toMatch(
    /<input[^>]*type="checkbox"[^>]*checked=""[^>]*value="running"/,
  );
  expect(markup).toMatch(/<option(?=[^>]*value="2")(?=[^>]*selected)[^>]*>/);
  expect(markup).toContain('aria-sort="descending"');
  expect(markup).toContain("Showing 51–87 out of 87 items");
};

describe("no-JS markup renders only over an href adapter", () => {
  it("draws links and GET forms over request navigation", () => {
    const markup = renderOver(
      createRequestNavigation({
        url: `https://example.test${SERVER_RENDER_HREF}`,
      }),
    );
    expectTheState(markup);
    const forms = listTags(markup, "form");
    expect(forms).toHaveLength(4);
    for (const form of forms) {
      expect(form).toContain('method="get"');
      expect(hasClass(form, "scripted")).toBe(false);
    }
    expect(
      listTags(markup, "button").filter((tag) => tag.includes('type="submit"')),
    ).toHaveLength(4);
    expect(markup).toContain('name="q"');
    expect(markup).toContain('name="status"');
    expect(markup).toContain('name="size"');
    expect(markup).toContain('name="page"');
    expect(markup).toContain(
      'href="/machines?status=running&amp;page=1&amp;size=50"',
    );
    expect(markup).toContain(
      'href="/machines?status=running&amp;sort=cores__desc&amp;page=1&amp;size=50"',
    );
  });

  it("draws the same controls inert under memory", () => {
    const markup = renderOver(createMemoryNavigation({ params: QUERY }));
    expectTheState(markup);
    const forms = listTags(markup, "form");
    expect(forms).toHaveLength(4);
    for (const form of forms) {
      expect(form).not.toContain("method=");
      expect(hasClass(form, "scripted")).toBe(true);
    }
    expect(
      listTags(markup, "a").filter((tag) => tag.includes("href=")),
    ).toEqual([]);
    expect(markup).not.toContain('type="submit"');
    expect(markup).not.toMatch(/<(?:input|select|button)\b[^>]* name="/);
    const scripted = listTags(markup, "button").filter((tag) =>
      hasClass(tag, "scripted"),
    );
    expect(scripted).toHaveLength(4);
  });
});
