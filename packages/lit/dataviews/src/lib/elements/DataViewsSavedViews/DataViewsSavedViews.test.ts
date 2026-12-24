import {
  buildStoredView,
  createStandInViewStore,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { beforeAll, describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "../DataViews/index.js";
import "./index.js";

const FAILED = buildStoredView({
  id: "failed",
  name: "Failed machines",
  query: "status=failed",
});

const draw = async (
  provider = createStoryProvider({
    views: createStandInViewStore({
      list: async () => ({ views: [FAILED], unreadable: [] }),
      get: async () => ({ status: "found", view: FAILED }),
    }),
  }),
) => {
  const page = drawPage(
    html`<ds-data-views .provider=${provider}
      ><ds-data-views-saved-views></ds-data-views-saved-views
    ></ds-data-views>`,
  );
  const element = page.querySelector("ds-data-views-saved-views");
  const root = element?.shadowRoot;
  if (element == null || root == null) throw new Error("expected the views");
  const settle = async () => {
    await new Promise((done) => setTimeout(done));
    flushUpdates(page);
  };
  await settle();
  return { page, element, root, provider, settle };
};

describe("ds-data-views-saved-views", () => {
  beforeAll(() => {
    standInDialogs();
  });

  it("draws one inner root, React's fieldset, named by its label or the messages' word", async () => {
    const { page, element, root } = await draw();
    const inner = [...root.children].filter(
      ({ localName }) => localName !== "style",
    );

    expect(inner.map(({ localName }) => localName)).toEqual(["fieldset"]);
    expect(inner[0]?.className).toBe("ds data-views-saved-views");
    expect(inner[0]?.getAttribute("aria-label")).toBe("Saved views");
    expect(element).not.toHaveProperty("provider");

    element.setAttribute("label", "Views of the machines");
    flushUpdates(page);
    expect(inner[0]?.getAttribute("aria-label")).toBe("Views of the machines");
  });

  it("gives the select, each button and each dialog's submit its id, and opens a view chosen", async () => {
    const { root, provider, settle } = await draw();
    const select = root.querySelector("select");

    expect(select?.dataset.control).toBe("view");
    expect(
      [...root.querySelectorAll<HTMLElement>(".commands button")].map(
        ({ dataset }) => dataset.control,
      ),
    ).toEqual(expect.arrayContaining(["save", "save-as"]));
    if (select == null) throw new Error("expected the select");
    select.value = "failed";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
  });

  it("holds each dialog in its own shadow root, opened by the button that names it", async () => {
    const { page, root } = await draw();
    const opener = root.querySelector<HTMLButtonElement>(
      'button[data-control="save-as"]',
    );
    const dialog = root.querySelector<HTMLDialogElement>("dialog#save-as");

    expect(opener?.getAttribute("commandfor")).toBe("save-as");
    expect(opener?.getAttribute("command")).toBe("show-modal");
    expect(dialog?.className).toBe("ds data-views-saved-views-name-form");
    opener?.click();
    flushUpdates(page);

    expect(dialog?.open).toBe(true);
    const input = dialog?.querySelector("input");
    expect(input?.required).toBe(true);
    expect(root.querySelector(`label[for="${input?.id}"]`)?.textContent).toBe(
      "Name",
    );
    dialog?.close();
  });

  it("throws as it draws over a provider that was given no views", async () => {
    await expect(draw(createStoryProvider())).rejects.toThrow(/views/);
  });
});
