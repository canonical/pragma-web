import { html } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "../DataViews/index.js";
import "./index.js";

/** A provider ordered by two terms of the reader's. */
const createSorted = () =>
  createStoryProvider({
    prepare: ({ store }) =>
      store.query.setSort([
        { field: "status", direction: "asc" },
        { field: "cores", direction: "desc" },
      ]),
  });

const draw = (provider = createSorted()) => {
  const page = drawPage(
    html`<ds-data-views .provider=${provider}
      ><ds-data-views-sort-panel></ds-data-views-sort-panel
    ></ds-data-views>`,
  );
  const element = page.querySelector("ds-data-views-sort-panel");
  const root = element?.shadowRoot;
  if (element == null || root == null) throw new Error("expected the panel");
  return { page, element, root, provider };
};

describe("ds-data-views-sort-panel", () => {
  it("draws one inner root, React's section, and takes no provider of its own", () => {
    const { element, root } = draw();
    const inner = [...root.children].filter(
      ({ localName }) => localName !== "style",
    );

    expect(inner.map(({ localName }) => localName)).toEqual(["section"]);
    expect(inner[0]?.className).toBe("ds data-views-sort-panel");
    expect(element).not.toHaveProperty("provider");
  });

  it("is named by its label, and by the messages' word without one", () => {
    const { page, element, root } = draw();
    const section = root.querySelector("section");
    expect(section?.getAttribute("aria-label")).toBe("Sort");

    element.setAttribute("label", "Order of the machines");
    flushUpdates(page);

    expect(section?.getAttribute("aria-label")).toBe("Order of the machines");
  });

  it("gives each control its id, described by its term, and changes the ordering", () => {
    const { page, root, provider } = draw();
    const buttons = [...root.querySelectorAll<HTMLButtonElement>("button")];

    expect(buttons.map(({ dataset }) => dataset.control)).toEqual([
      "status:up",
      "status:down",
      "status:remove",
      "cores:up",
      "cores:down",
      "cores:remove",
    ]);
    expect(buttons.map(({ disabled }) => disabled)).toEqual([
      true,
      false,
      false,
      false,
      true,
      false,
    ]);
    const described = buttons[1]?.getAttribute("aria-describedby") ?? "";
    expect(root.getElementById(described)?.textContent).toBe(
      "Status, ascending",
    );

    buttons[1]?.click();
    flushUpdates(page);

    expect(
      provider.store.query.state.get().slice.sort.map(({ field }) => field),
    ).toEqual(["cores", "status"]);
  });

  it("says what orders the rows where the reader states no term", () => {
    const { root } = draw(createStoryProvider());

    expect(root.querySelector("ol")).toBeNull();
    expect(root.querySelector("p")?.textContent).toBe(
      "Not sorted: the source documents no order.",
    );
  });
});
