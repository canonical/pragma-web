import { createAddressedNavigation } from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "../DataViews/index.js";
import "./index.js";

const draw = (
  provider = createStoryProvider(),
  primary?: readonly string[],
) => {
  const page = drawPage(
    html`<ds-data-views .provider=${provider}
      ><ds-data-views-filters .primary=${primary}></ds-data-views-filters
    ></ds-data-views>`,
  );
  const element = page.querySelector("ds-data-views-filters");
  const root = element?.shadowRoot;
  if (element == null || root == null) throw new Error("expected the filters");
  return { page, element, root, provider };
};

describe("ds-data-views-filters", () => {
  it("draws one inner root, React's form, and takes no provider of its own", () => {
    const { element, root } = draw();
    const inner = [...root.children].filter(
      ({ localName }) => localName !== "style",
    );

    expect(inner.map(({ localName }) => localName)).toEqual(["form"]);
    expect(inner[0]?.className).toBe("ds data-views-filters scripted");
    expect(element).not.toHaveProperty("provider");
  });

  it("names its group by its label, and by the messages' word without one", () => {
    const { page, element, root } = draw();
    expect(root.querySelector("legend")?.textContent).toBe("Filters");

    element.setAttribute("label", "Narrow the machines");
    flushUpdates(page);

    expect(root.querySelector("legend")?.textContent).toBe(
      "Narrow the machines",
    );
  });

  it("shows the query that applies, and applies each edit as it is made", () => {
    const { page, root, provider } = draw(
      createStoryProvider({ query: "status=failed" }),
    );
    const failed = root.querySelector<HTMLInputElement>(
      'input[type="checkbox"][value="failed"]',
    );
    expect(failed?.checked).toBe(true);

    failed?.click();
    flushUpdates(page);

    expect(provider.store.query.state.get().slice.filter).toEqual([]);
  });

  it("keeps the fields marked primary in sight, and the others under More filters", () => {
    const { root } = draw(createStoryProvider(), ["status"]);

    expect(
      [...root.querySelectorAll(".group > fieldset > legend")].map(
        ({ textContent }) => textContent,
      ),
    ).toEqual(["Status is any of"]);
    expect(root.querySelector("details.more summary")?.textContent).toBe(
      "More filters",
    );
  });

  it("is a GET form over an address, each control named as the address spells it", () => {
    const { root } = draw(
      createStoryProvider({
        query: "status=failed&q=birch",
        navigation: createAddressedNavigation(),
      }),
    );
    const form = root.querySelector("form");

    expect(form?.getAttribute("method")).toBe("get");
    expect(
      form?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.name,
    ).toBe("status");
    expect(
      [
        ...(form?.querySelectorAll<HTMLInputElement>(
          ':scope > input[type="hidden"]',
        ) ?? []),
      ].map(({ name }) => name),
    ).toContain("q");
    expect(form?.querySelector(":scope > .submit")).not.toBeNull();
  });

  it("throws as it draws where a primary field is none of the collection's", () => {
    expect(() => draw(createStoryProvider(), ["nope"])).toThrow(
      'the schema has no field "nope" to mark primary',
    );
  });
});
