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
  provider = createStoryProvider({ query: "page=2&size=5" }),
  sizes: readonly number[] | undefined = [5, 10, 25],
) => {
  const page = drawPage(
    html`<ds-data-views-pagination
      .provider=${provider}
      .sizes=${sizes}
    ></ds-data-views-pagination>`,
  );
  const element = page.querySelector("ds-data-views-pagination");
  const root = element?.shadowRoot;
  if (element == null || root == null) throw new Error("expected the bar");
  return { page, element, root, provider };
};

describe("ds-data-views-pagination", () => {
  it("draws one inner root with React's class, and leaves its own classes to the page", () => {
    const { element, root } = draw();
    const inner = [...root.children].filter(
      ({ localName }) => localName !== "style",
    );

    expect(inner).toHaveLength(1);
    expect(inner[0]?.localName).toBe("nav");
    expect(inner[0]?.className).toBe("ds data-table-pagination-bar dense");
    expect(element.hasAttribute("class")).toBe(false);
  });

  it("is named by its label, and by the messages' word without one", () => {
    const { page, element, root } = draw();
    expect(root.querySelector("nav")?.getAttribute("aria-label")).toBe(
      "Pagination",
    );

    element.setAttribute("label", "Machines pagination");
    flushUpdates(page);

    expect(root.querySelector("nav")?.getAttribute("aria-label")).toBe(
      "Machines pagination",
    );
  });

  it("shows the page, the sizes on offer and the rows on screen", () => {
    const { root } = draw();

    expect(root.querySelector<HTMLSelectElement>("#page")?.value).toBe("2");
    expect(
      [...root.querySelectorAll("#size option")].map((o) => o.textContent),
    ).toEqual(["5", "10", "25"]);
    expect(root.querySelector('[role="status"]')?.textContent).toBe(
      "Showing 6–10 out of 12 machines",
    );
    expect(root.querySelector("#total")?.textContent).toBe("of 3 pages");
  });

  it("moves the provider's window as a page or a size is chosen", () => {
    const { page, root, provider } = draw();
    const size = root.querySelector<HTMLSelectElement>("#size");
    if (size === null) throw new Error("expected the size select");

    root.querySelector<HTMLElement>(".next")?.click();
    flushUpdates(page);
    expect(provider.store.query.state.get().window.page).toBe(3);

    size.value = "10";
    size.dispatchEvent(new Event("change", { bubbles: true }));
    flushUpdates(page);
    expect(provider.store.query.state.get().window).toMatchObject({
      page: 1,
      size: 10,
    });
  });

  it("keeps its links once scripts run, over an address, and hides the forms' submits", () => {
    const { root } = draw(
      createStoryProvider({
        query: "page=2&size=5",
        navigation: createAddressedNavigation(),
      }),
    );

    expect(root.querySelector("a.next")?.getAttribute("href")).toBe(
      "/machines?page=3&size=5",
    );
    expect(root.querySelector("nav")?.hasAttribute("data-hydrated")).toBe(true);
    expect(root.querySelector("form.page")?.getAttribute("method")).toBe("get");
  });

  it("hands the focus to the page select when the focused way becomes unavailable", () => {
    const { page, root } = draw();
    const next = root.querySelector<HTMLElement>(".next");

    next?.focus();
    next?.click();
    flushUpdates(page);

    expect(root.querySelector<HTMLButtonElement>(".next")?.disabled).toBe(true);
    expect(root.activeElement?.id).toBe("page");
  });

  it("pages the root's provider where it is given none", () => {
    const page = drawPage(
      html`<ds-data-views
        .provider=${createStoryProvider({ query: "page=1&size=5" })}
        ><ds-data-views-pagination></ds-data-views-pagination
      ></ds-data-views>`,
    );

    expect(
      page
        .querySelector("ds-data-views-pagination")
        ?.shadowRoot?.querySelector('[role="status"]')?.textContent,
    ).toBe("Showing 1–5 out of 12 machines");
  });
});
