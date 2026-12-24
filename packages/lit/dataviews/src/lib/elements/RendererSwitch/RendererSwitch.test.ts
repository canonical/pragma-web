import { machineCollection } from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import { createColumns } from "../../columns/index.js";
import "../DataViews/index.js";
import "../DataViewsTable/index.js";
import "./index.js";
import type { RendererChoice } from "./types.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name", rowHeader: true }, { field: "status" }],
});

const TABLE: RendererChoice = {
  id: "table",
  label: "Table",
  content: html`<ds-data-views-table
    label="Machines"
    .columns=${columns}
  ></ds-data-views-table>`,
};
const LIST: RendererChoice = {
  id: "list",
  label: "List",
  content: html`<p class="list">A list</p>`,
};

/** A switch inside a root, over the renderers given. */
const draw = (renderers: readonly RendererChoice[] = [TABLE, LIST]) => {
  const page = drawPage(
    html`<ds-data-views .provider=${createStoryProvider()}
      ><ds-renderer-switch
        label="Show machines as"
        .renderers=${renderers}
      ></ds-renderer-switch
    ></ds-data-views>`,
  );
  const element = page.querySelector("ds-renderer-switch");
  const root = element?.shadowRoot;
  if (element == null || root == null) throw new Error("expected the switch");
  return {
    page,
    element,
    root,
    readShown: () =>
      [...root.querySelectorAll("section[data-renderer]")].map((region) =>
        region.getAttribute("data-renderer"),
      ),
    readPressed: () =>
      [...root.querySelectorAll(".choice button")].map((button) =>
        button.getAttribute("aria-pressed"),
      ),
    choose: (name: string) => {
      const button = [
        ...root.querySelectorAll<HTMLElement>(".choice button"),
      ].find(({ textContent }) => textContent === name);
      if (button === undefined) throw new Error(`no choice offers ${name}`);
      button.click();
      flushUpdates(page);
    },
  };
};

describe("ds-renderer-switch", () => {
  it("draws the first renderer alone, in a region named for it, and offers each after it", () => {
    const { root, readShown, readPressed } = draw();
    const choice = root.querySelector(".choice");

    expect(readShown()).toEqual(["table"]);
    expect(
      root.querySelector("section[data-renderer]")?.getAttribute("aria-label"),
    ).toBe("Table");
    // The renderer is in the root's reach, through the switch's shadow root.
    expect(
      root
        .querySelector("ds-data-views-table")
        ?.shadowRoot?.querySelectorAll("tbody tr").length,
    ).toBeGreaterThan(0);
    expect(root.querySelector("section")?.getAttribute("aria-label")).toBe(
      "Show machines as",
    );
    expect(choice?.getAttribute("role")).toBe("group");
    expect(choice?.getAttribute("aria-label")).toBe("Show machines as");
    expect(readPressed()).toEqual(["true", "false"]);
    expect(choice?.querySelector("button")?.className).toBe(
      "ds button primary",
    );
  });

  it("draws the chosen renderer in place of the other", () => {
    const { root, choose, readShown, readPressed } = draw();

    choose("List");

    expect(readShown()).toEqual(["list"]);
    expect(root.querySelector("ds-data-views-table")).toBeNull();
    expect(root.querySelector(".list")?.textContent).toBe("A list");
    expect(readPressed()).toEqual(["false", "true"]);
  });

  it("forgets a choice that is no longer offered, should it come back", () => {
    const { page, element, choose, readShown } = draw();
    choose("List");

    element.renderers = [TABLE];
    flushUpdates(page);
    expect(readShown()).toEqual(["table"]);

    element.renderers = [TABLE, LIST];
    flushUpdates(page);
    expect(readShown()).toEqual(["table"]);
  });

  it("is named by the root's words without a label, and by its own outside a root", () => {
    const rooted = draw();
    rooted.element.removeAttribute("label");
    flushUpdates(rooted.page);
    expect(
      rooted.root.querySelector(".choice")?.getAttribute("aria-label"),
    ).toBe("Show as");

    const page = drawPage(
      html`<ds-renderer-switch
        .messages=${{ renderer: "Draw as" }}
        .renderers=${[LIST]}
      ></ds-renderer-switch>`,
    );
    expect(
      page
        .querySelector("ds-renderer-switch")
        ?.shadowRoot?.querySelector(".choice")
        ?.getAttribute("aria-label"),
    ).toBe("Draw as");
  });

  it("waits outside a root with no words of its own, and for its renderers", () => {
    const page = drawPage(
      html`<ds-renderer-switch .renderers=${[LIST]}></ds-renderer-switch
        ><ds-renderer-switch .messages=${{}}></ds-renderer-switch>`,
    );

    for (const element of page.querySelectorAll("ds-renderer-switch")) {
      expect(element.shadowRoot?.querySelector("section")).toBeNull();
    }
  });

  it("throws as it draws with no renderer, and with two of one id", () => {
    expect(() => draw([])).toThrow(
      "<ds-renderer-switch> requires at least one renderer",
    );
    expect(() => draw([TABLE, { ...LIST, id: "table" }])).toThrow(
      "<ds-renderer-switch> requires a distinct id for each renderer",
    );
  });
});
