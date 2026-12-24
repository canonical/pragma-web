import { html, nothing, type TemplateResult } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import "../../elements/DataViews/index.js";
import RootedElement from "../elements/RootedElement.js";
import FiltersController from "./FiltersController.js";
import renderFiltersForm from "./renderFiltersForm.js";

/** A host that draws one filters form, with the fields it marks primary. */
class Filtering extends RootedElement {
  primary: readonly string[] | undefined;

  readonly form = new FiltersController(this, {
    scope: () => this.scope,
    primary: () => this.primary,
    form: () => this.innerRoot,
    isScripted: () => this.scripted,
  });

  protected override render(): TemplateResult | typeof nothing {
    const { machine, state } = this.form;
    return machine === undefined ||
      state === undefined ||
      this.scope === undefined
      ? nothing
      : renderFiltersForm({
          filters: machine,
          state,
          label: "Filters",
          messages: this.scope.messages,
          id: "filters",
          scripted: this.scripted,
        });
  }
}
customElements.define("test-filtering-part", Filtering);

const draw = (provider = createStoryProvider()) => {
  const page = drawPage(
    html`<ds-data-views .provider=${provider}
      ><test-filtering-part .primary=${["status"]}></test-filtering-part
    ></ds-data-views>`,
  );
  const host = page.querySelector<Filtering>("test-filtering-part");
  const root = host?.shadowRoot;
  if (host == null || root == null) throw new Error("expected the host");
  return { page, host, root, provider };
};

describe("FiltersController", () => {
  it("holds the form's machine over the root's records, with the fields marked primary", () => {
    const { page, host, root, provider } = draw();
    expect(host.form.state?.controls.map(({ id }) => id)).toHaveLength(1);
    expect(host.form.state?.more?.controls.length).toBeGreaterThan(0);

    root.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click();
    flushUpdates(page);

    expect(provider.store.query.state.get().slice.filter).toHaveLength(1);
    expect(root.querySelector("input")?.checked).toBe(true);
  });

  it("keeps the machine while the same fields are marked again, and follows other ones", () => {
    const { page, host } = draw();
    const { machine } = host.form;

    host.primary = ["status"];
    host.requestUpdate();
    flushUpdates(page);
    expect(host.form.machine).toBe(machine);
    expect(host.form.state?.more).not.toBeNull();

    host.primary = undefined;
    host.requestUpdate();
    flushUpdates(page);
    expect(host.form.state?.more).toBeNull();
  });

  it("tells the machine at once where focus is among its controls", () => {
    const { page, host, root } = draw();
    const [first] = host.form.state?.controls ?? [];
    if (first?.kind !== "choices") throw new Error("expected a set");
    const [option] = first.options;

    root.querySelector<HTMLElement>(`[data-control="${option?.id}"]`)?.focus();
    option && host.form.machine?.choose(option.id);
    flushUpdates(page);

    // The control stands, so focus is asked for nowhere else.
    expect(host.form.state?.focus).toBeNull();
    expect(root.activeElement?.getAttribute("data-control")).toBe(option?.id);
  });

  it("keeps More filters open under another provider", () => {
    const { page, host, root } = draw();
    host.form.machine?.setMoreOpen(true);
    flushUpdates(page);
    expect(root.querySelector("details")?.open).toBe(true);

    const root2 = page.querySelector("ds-data-views");
    if (root2 === null) throw new Error("expected the root");
    root2.provider = createStoryProvider();
    flushUpdates(page);

    expect(host.form.state?.more?.open).toBe(true);
  });
});
