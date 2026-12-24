import { declareCapabilities } from "@canonical/dataviews-core";
import {
  createAddressedNavigation,
  createMachineSource,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "../DataViews/index.js";
import "./index.js";

const draw = (provider = createStoryProvider({ query: "q=birch" })) => {
  const page = drawPage(
    html`<ds-data-views .provider=${provider}
      ><ds-data-views-search></ds-data-views-search
    ></ds-data-views>`,
  );
  const element = page.querySelector("ds-data-views-search");
  const root = element?.shadowRoot;
  const input = root?.querySelector("input");
  if (element == null || root == null || input == null) {
    throw new Error("expected the search");
  }
  return { page, element, root, input, provider };
};

describe("ds-data-views-search", () => {
  it("draws the search landmark around React's form, and takes no provider of its own", () => {
    const { element, root } = draw();
    const inner = [...root.children].filter(
      ({ localName }) => localName !== "style",
    );

    expect(inner.map(({ localName }) => localName)).toEqual(["search"]);
    expect(root.querySelector("form")?.className).toBe(
      "ds data-views-search scripted",
    );
    expect(element).not.toHaveProperty("provider");
  });

  it("shows the applied search, and applies each edit as it is typed", () => {
    const { page, input, provider } = draw();
    expect(input.value).toBe("birch");

    input.value = "elm";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    flushUpdates(page);

    expect(provider.store.query.state.get().slice.search).toBe("elm");
    expect(input.value).toBe("elm");
  });

  it("is named by its label, and takes the input's attributes and a hint tied to it", () => {
    const { page, element, root, input } = draw();
    expect(root.querySelector("label")?.textContent).toBe("Search");
    expect(input.hasAttribute("aria-describedby")).toBe(false);

    element.setAttribute("label", "Search machines");
    element.setAttribute("placeholder", "Host or owner");
    element.setAttribute("autocomplete", "off");
    element.setAttribute("description", "Searches hosts and owners.");
    flushUpdates(page);

    expect(root.querySelector("label")?.textContent).toBe("Search machines");
    expect(root.querySelector("label")?.htmlFor).toBe(input.id);
    expect(input.placeholder).toBe("Host or owner");
    expect(input.getAttribute("autocomplete")).toBe("off");
    expect(
      root.getElementById(input.getAttribute("aria-describedby") ?? "")
        ?.textContent,
    ).toBe("Searches hosts and owners.");
  });

  it("is a GET form over an address, with what else the address holds", () => {
    const { root, input } = draw(
      createStoryProvider({
        query: "q=birch&status=failed&page=2&size=5",
        navigation: createAddressedNavigation(),
      }),
    );
    const form = root.querySelector("form");

    expect(form?.getAttribute("method")).toBe("get");
    expect(form?.className).toBe("ds data-views-search");
    expect(input.name).toBe("q");
    expect(
      [...root.querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map(
        ({ name, value }) => `${name}=${value}`,
      ),
    ).toEqual(["status=failed", "page=1", "size=5"]);
    expect(root.querySelector("button")?.type).toBe("submit");
  });

  it("has no method, name or submit where nothing leads anywhere", () => {
    const { root, input } = draw();

    expect(root.querySelector("form")?.hasAttribute("method")).toBe(false);
    expect(input.hasAttribute("name")).toBe(false);
    expect(root.querySelector("button")).toBeNull();
  });

  it("throws as it draws over a source that declares no search", () => {
    const source = () => ({
      ...createMachineSource(),
      capabilities: declareCapabilities(machineCollection, {}),
    });

    expect(() => draw(createStoryProvider({ source }))).toThrow(
      "<ds-data-views-search> requires a source that declares search; this provider's declares none",
    );
  });
});
