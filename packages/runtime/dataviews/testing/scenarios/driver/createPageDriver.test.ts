// @vitest-environment jsdom
import { html, LitElement, nothing, type TemplateResult } from "lit";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import installFakeClock from "../../installFakeClock.js";
import listScenarios from "../listScenarios.js";
import type { Scenario, ScenarioDriver } from "../types.js";
import attachMarkup from "./attachMarkup.js";
import createPageDriver from "./createPageDriver.js";

/** The page a scenario asks for. */
type Setup = Parameters<Parameters<Scenario["run"]>[0]>[0];

/**
 * Define an element with a name to edit inside its shadow root: Edit opens
 * the field, Enter keeps what it holds.
 */
const defineNameEditor = (): void => {
  class NameEditor extends LitElement {
    #name = "alpha";
    #isEditing = false;

    #setEditing(isEditing: boolean): void {
      this.#isEditing = isEditing;
      this.requestUpdate();
    }

    override render(): TemplateResult {
      return this.#isEditing
        ? html`<input
            aria-label="Name"
            .value=${this.#name}
            @input=${(event: Event) => {
              if (event.target instanceof HTMLInputElement) {
                this.#name = event.target.value;
              }
            }}
            @keydown=${(event: KeyboardEvent) => {
              if (event.key === "Enter") this.#setEditing(false);
            }}
          />`
        : html`<button @click=${() => this.#setEditing(true)}>
            Edit ${this.#name}
          </button>`;
    }

    override updated(): void {
      this.renderRoot.querySelector("input")?.focus();
    }
  }
  customElements.define("test-name-editor", NameEditor);
};

/**
 * An element over a provider's selection: nothing is drawn while it is
 * empty, and its actions are given to a slot.
 */
class ActionBar extends LitElement {
  #provider: Setup["provider"] | null = null;
  #release = (): void => {};

  set provider(provider: Setup["provider"]) {
    this.#provider = provider;
  }

  /** Draw what changed now, which Lit leaves to a later microtask. */
  draw(): void {
    if (this.isUpdatePending) this.performUpdate();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#release =
      this.#provider?.store.selection.state.subscribe(() =>
        this.requestUpdate(),
      ) ?? this.#release;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#release();
  }

  override render(): TemplateResult | typeof nothing {
    const selection = this.#provider?.store.selection;
    const count = selection?.state.get().ids.size ?? 0;
    if (count === 0) return nothing;
    return html`<div role="group" aria-label="Selection">
      <span role="status">
        ${count} records selected
      </span>
      <button @click=${() => selection?.set([])}>
        Deselect ${count} records
      </button>
      <slot name="actions"></slot>
    </div>`;
  }
}

/** Mount a scenario's action bar in Lit; its table is not drawn. */
const mountActionBar = ({ provider, parts }: Setup): ScenarioDriver => {
  const container = attachMarkup("");
  const bar = new ActionBar();
  bar.provider = provider;
  for (const { actions } of parts) {
    if (!Array.isArray(actions)) continue;
    for (const action of actions) {
      const button = document.createElement("button");
      button.slot = "actions";
      button.textContent = String(action);
      bar.append(button);
    }
  }
  container.append(bar);
  return createPageDriver({
    container,
    flush: (work) => {
      work();
      bar.draw();
    },
    advance: async () => {
      await vi.advanceTimersByTimeAsync(100);
    },
    hydrate: () => {},
    resize: () => {},
    dispose: () => container.remove(),
  });
};

/** A driver over markup, with the clock its settling needs. */
const drive = (markup: string) => {
  installFakeClock("every");
  const container = attachMarkup(markup);
  const acts = { hydrate: vi.fn(), resize: vi.fn(), dispose: vi.fn() };
  const driver = createPageDriver({
    container,
    flush: (work) => {
      work();
    },
    advance: async () => {
      await vi.advanceTimersByTimeAsync(100);
    },
    ...acts,
  });
  onTestFinished(driver.dispose);
  return { driver, container, ...acts };
};

describe("createPageDriver", () => {
  it("finds, presses, types and reads the focus inside a Lit element's shadow root", async () => {
    defineNameEditor();
    const { driver } = drive("<test-name-editor></test-name-editor>");
    await driver.settle();
    expect(driver.readText().trim()).toMatch(/^Edit\s+alpha$/);
    driver.press({ role: "button", name: "Edit alpha" });
    expect(driver.readFocus()).toMatchObject({
      role: "button",
      name: "Edit alpha",
    });
    await driver.settle();
    const field = { role: "textbox", name: "Name" };
    expect(driver.readFocus()).toMatchObject(field);
    driver.type(field, "beta");
    driver.pressKey(field, { key: "Enter" });
    await driver.settle();
    expect(driver.list("textbox")).toEqual([]);
    expect(driver.list("button")).toMatchObject([{ name: "Edit beta" }]);
  });

  it("runs a shared scenario over a Lit element that takes its actions in a slot", async () => {
    installFakeClock("every");
    customElements.define("test-action-bar", ActionBar);
    const [scenario] = listScenarios(["ActionBar"]);
    expect(scenario?.id).toBe("ACTION.BAR.1");
    await scenario?.run(mountActionBar);
  });

  it("says where a control is, by the names around it", () => {
    const { driver } = drive(`
      <fieldset aria-label="Filters">
        <details open><summary>More filters</summary><input aria-label="cpu"></details>
      </fieldset>
    `);
    const [control] = driver.list("textbox");
    expect(control?.["in"]).toEqual(["Filters", "", "More filters"]);
  });

  it("lists a control's description, where it has one", () => {
    const { driver } = drive(`
      <button aria-describedby="why">Add</button><p id="why">Busy</p>
      <button>Close</button>
    `);
    const [add, close] = driver.list("button");
    expect(add).toHaveProperty("description", "Busy");
    expect(close).not.toHaveProperty("description");
  });

  it("acts on the very control it listed, though another has its name", () => {
    const { driver } = drive("<button>Remove</button><button>Remove</button>");
    const [, second] = driver.list("button");
    if (second === undefined) throw new Error("expected two buttons");
    driver.focus(second);
    expect(driver.list("button").map((one) => one["focused"])).toEqual([
      false,
      true,
    ]);
    driver.pressKey(null, { key: "Tab", shift: true });
    expect(driver.list("button").at(0)).toHaveProperty("focused", true);
  });

  it("has no focus once it leaves the parts, and fails on what has no role", () => {
    const { driver, container } = drive(
      '<button>Save</button><b role="option" tabindex="-1">gpu</b><p tabindex="0">',
    );
    driver.focus({ role: "button", name: null });
    driver.leave();
    expect(driver.readFocus()).toBeNull();
    driver.focus({ role: "option", name: "gpu" });
    expect(driver.readFocus()).toHaveProperty("name", "gpu");
    container.querySelector("p")?.focus();
    expect(driver.readFocus).toThrow("the focus is on no control: <p");
  });

  it("keeps each announcement once, after it has left the page", async () => {
    const { driver, container } = drive(
      '<div class="ds data-views-announcer" aria-live="polite"></div>',
    );
    await driver.settle();
    container
      .querySelector("div")
      ?.insertAdjacentHTML("beforeend", "<p>Sorted.</p>");
    await driver.settle();
    await driver.settle();
    container.replaceChildren();
    expect(driver.readAnnouncements()).toEqual(["Sorted."]);
  });

  it("fails where the control is not on the page", () => {
    const { driver } = drive("");
    expect(() => driver.press({ role: "button", name: "Save" })).toThrow(
      'no button "Save"',
    );
  });

  it("leaves the page's own acts to the page", () => {
    const { driver, hydrate, resize, dispose } = drive("");
    driver.hydrate();
    driver.resize(320);
    driver.dispose();
    expect(hydrate).toHaveBeenCalledOnce();
    expect(resize).toHaveBeenCalledWith(320);
    expect(dispose).toHaveBeenCalledOnce();
    expect(document.body.textContent).not.toContain("Elsewhere");
  });
});
