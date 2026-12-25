import { html, nothing } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "../DataViews/index.js";
import "./index.js";

const draw = (indicator?: string) => {
  const provider = createStoryProvider();
  const page = drawPage(
    html`<ds-data-views .provider=${provider}
      ><ds-data-views-action-bar
        >${
          indicator === undefined
            ? nothing
            : html`<span slot="indicator">${indicator}</span>`
        }<button slot="actions">Archive</button></ds-data-views-action-bar
      ></ds-data-views>`,
  );
  const element = page.querySelector("ds-data-views-action-bar");
  const root = element?.shadowRoot;
  if (element == null || root == null) throw new Error("expected the bar");
  const select = (...ids: string[]) => {
    provider.store.selection.add(ids);
    flushUpdates(page);
  };
  return { page, element, root, provider, select };
};

describe("ds-data-views-action-bar", () => {
  it("draws nothing over no selection, and React's fieldset over one", () => {
    const { element, root, select } = draw();
    expect(root.querySelector("fieldset")).toBeNull();

    select("m-01", "m-02");

    const bar = root.querySelector("fieldset");
    expect(bar?.className).toBe("ds data-table-action-bar contrasted");
    expect(bar?.getAttribute("aria-label")).toBe("Selection actions");
    expect(bar?.querySelector(":scope > [role='status']")?.textContent).toBe(
      "2 machines selected",
    );
    expect(
      bar?.querySelector("button.deselect")?.getAttribute("aria-label"),
    ).toBe("Deselect 2 machines");
    expect(element).not.toHaveProperty("provider");
  });

  it("shows the page's actions and its indicator in its slots, the indicator in place of the count", () => {
    const { root, select } = draw("Two of them");
    select("m-01", "m-02");

    expect(
      [...root.querySelectorAll("slot")].map((slot) => [
        slot.name,
        slot.assignedElements().map(({ textContent }) => textContent),
      ]),
    ).toEqual([
      ["indicator", ["Two of them"]],
      ["actions", ["Archive"]],
    ]);
    expect(root.querySelector("[role='status']")).toBeNull();
  });

  it("is named by its label, and shows no count with hide-count", () => {
    const { page, element, root, select } = draw();
    select("m-01");

    element.setAttribute("label", "Selected machines");
    element.toggleAttribute("hide-count", true);
    flushUpdates(page);

    expect(root.querySelector("fieldset")?.getAttribute("aria-label")).toBe(
      "Selected machines",
    );
    expect(root.querySelector("[role='status']")).toBeNull();
    expect(element.hideCount).toBe(true);
  });

  it("describes its deselect button by a tooltip that says what it clears, once scripts run", () => {
    const { root, select } = draw();
    select("m-01", "m-02");

    const description = root
      .querySelector("button.deselect")
      ?.getAttribute("aria-describedby");
    expect(root.getElementById(description ?? "")?.textContent?.trim()).toBe(
      "Deselect 2 machines",
    );
  });

  it("clears the selection from its deselect button, and leaves", () => {
    const { page, root, provider, select } = draw();
    select("m-01");

    root.querySelector<HTMLElement>("button.deselect")?.click();
    flushUpdates(page);

    expect(provider.store.selection.state.get().ids.size).toBe(0);
    expect(root.querySelector("fieldset")).toBeNull();
  });
});
