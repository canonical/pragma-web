/** What the machine controller is asked with. Not part of the binding. */
import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { FocusTarget, Machine } from "@canonical/dataviews-core/bindings";
import { html, LitElement } from "lit";
import { customElement } from "lit/decorators.js";
import MachineController from "../lib/controllers/MachineController.js";
import ProviderElement from "../lib/ProviderElement.js";

type State = { readonly focus: FocusTarget | null; readonly drawn: boolean };

/** A machine of nothing but focus, which writes down what it is told. */
class FocusMachine implements Machine<State> {
  readonly told: string[] = [];
  private value: State = { focus: null, drawn: true };
  private readonly listeners = new Set<() => void>();
  readonly state: ReadonlyChannel<State> = {
    get: () => this.value,
    subscribe: (listener) => {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    },
  };
  readonly observe = (): (() => void) => {
    this.told.push("observe");
    return () => this.told.push("rest");
  };
  readonly update = (): void => {
    this.told.push("update");
  };
  readonly arrive = (id: string): void => {
    this.told.push(`arrive ${id}`);
  };
  readonly leave = (): void => {
    this.told.push("leave");
  };
  readonly focused = (): void => {
    this.set({ focus: null });
  };
  set(next: Partial<State>): void {
    this.value = { ...this.value, ...next };
    for (const listener of [...this.listeners]) {
      listener();
    }
  }
}

/** A field of a design system: its input is in a root of its own. */
@customElement("lab-field")
export class LabField extends LitElement {
  static override shadowRootOptions = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };
  override render() {
    return html`<span>Label</span><input value="abc" />`;
  }
}

/** A part with native controls, a field, a popover and a dialog. */
@customElement("lab-focus")
export class LabFocus extends ProviderElement {
  readonly fake = new FocusMachine();
  private readonly controller = new MachineController(this, () => this.fake, {
    scope: () => this.scope,
    config: () => NOTHING,
  });

  override render() {
    return html`
      <button data-control="one">one</button>
      ${this.controller.state?.drawn ? html`<button data-control="two">two</button>` : html`<a href="#" data-control="two">two</a>`}
      <lab-field data-control="field"></lab-field>
      <button id="popover-trigger" popovertarget="panel">Panel</button>
      <div id="panel" popover><button id="in-panel">in panel</button><lab-field id="deep"></lab-field></div>
      <button id="dialog-trigger" @click=${() => this.renderRoot.querySelector("dialog")?.showModal()}>Sheet</button>
      <dialog><button id="in-dialog">in dialog</button></dialog>
      <span id="blank">blank</span>
    `;
  }
}
const NOTHING = {};
