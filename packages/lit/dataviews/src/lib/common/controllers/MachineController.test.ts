import type { ReadonlyChannel } from "@canonical/dataviews-core";
import { html, LitElement } from "lit";
import { describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  createTestChannel,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import createRootValue from "../context/createRootValue.js";
import type { RootValue } from "../context/types.js";
import MachineController from "./MachineController.js";

type Config = { readonly table: string };

/** A machine that records what it is told, as the core's machines are. */
const createMachine = () => {
  const state = createTestChannel<{
    focus: null | { kind: "control"; id: string };
  }>({
    focus: null,
  });
  const stop = vi.fn();
  return {
    state: state as ReadonlyChannel<object> & typeof state,
    observe: vi.fn(() => stop),
    update: vi.fn(),
    focused: vi.fn(() => state.set({ focus: null })),
    stop,
  };
};

type Fake = ReturnType<typeof createMachine>;

class Holding extends LitElement {
  scope: RootValue | undefined = createRootValue(createStoryProvider());
  config: Config = { table: "a" };
  scripted = true;
  readonly made: Fake[] = [];
  readonly held = new MachineController<Config, Fake>(
    this,
    () => {
      const machine = createMachine();
      this.made.push(machine);
      return machine;
    },
    {
      scope: () => this.scope,
      config: () => this.config,
      part: () => this.renderRoot.querySelector("div"),
      isScripted: () => this.scripted,
    },
  );

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    this.held.machine;
    return html`<div><button data-control="go">Go</button></div>`;
  }
}
customElements.define("test-holding-machine", Holding);

const draw = (): { page: HTMLElement; host: Holding } => {
  const page = drawPage(html`<test-holding-machine></test-holding-machine>`);
  const host = page.querySelector<Holding>("test-holding-machine");
  if (host === null) throw new Error("expected the host");
  return { page, host };
};

describe("MachineController", () => {
  it("makes one machine for a provider, and another for another provider", () => {
    const { page, host } = draw();
    const first = host.held.machine;

    host.requestUpdate();
    flushUpdates(page);
    expect(host.held.machine).toBe(first);

    host.scope = createRootValue(createStoryProvider());
    host.requestUpdate();
    flushUpdates(page);
    expect(host.held.machine).not.toBe(first);
    expect(host.made[0]?.stop).toHaveBeenCalled();
  });

  it("has no machine while the host waits for a provider", () => {
    const { page, host } = draw();

    host.scope = undefined;
    host.requestUpdate();
    flushUpdates(page);

    expect(host.held.machine).toBeUndefined();
  });

  it("hands over new words and configuration before the next drawing", () => {
    const { page, host } = draw();
    const [machine] = host.made;
    expect(machine?.update).not.toHaveBeenCalled();

    host.config = { table: "b" };
    host.requestUpdate();
    flushUpdates(page);

    expect(machine?.update).toHaveBeenCalledTimes(1);
    expect(machine?.update.mock.calls[0]?.[0]).toMatchObject({ table: "b" });
  });

  it("draws the host again when the machine's state moves", () => {
    const { page, host } = draw();
    const drawn = vi.spyOn(host, "performUpdate");

    host.made[0]?.state.set({ focus: null });
    flushUpdates(page);

    expect(drawn).toHaveBeenCalledTimes(1);
  });

  it("moves focus where the machine asks, and says it has", () => {
    const { page, host } = draw();
    const [machine] = host.made;

    machine?.state.set({ focus: { kind: "control", id: "go" } });
    flushUpdates(page);

    expect(host.shadowRoot?.activeElement?.textContent).toBe("Go");
    expect(machine?.focused).toHaveBeenCalledTimes(1);
  });

  it("stops observing as the host leaves the page", () => {
    const { host } = draw();

    host.remove();

    expect(host.made[0]?.stop).toHaveBeenCalled();
  });
});
