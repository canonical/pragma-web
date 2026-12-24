import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { FocusTarget } from "@canonical/dataviews-core/bindings";
import {
  type MoveFocusOptions,
  moveFocus,
} from "@canonical/dataviews-core/focus";
import type { ReactiveController, ReactiveElement } from "lit";
import type { RootValue } from "../context/types.js";

/** What every machine of the core is, as far as a part holds one. */
type HeldMachine<TConfig extends object> = {
  readonly state: ReadonlyChannel<object>;
  readonly observe: () => () => void;
  readonly update: (
    next: Partial<
      Pick<RootValue, "messages" | "names" | "announcer"> & TConfig
    >,
  ) => void;
  /** Only a machine that asks for focus has it. */
  readonly focused?: () => void;
};

type Options<TConfig extends object> = MoveFocusOptions & {
  /** What the machine is built from; undefined while the part waits. */
  readonly scope: () => RootValue | undefined;
  /** What the machine takes beside it: the same object until it changes. */
  readonly config: () => TConfig;
  /** What holds the machine's controls, once drawn. */
  readonly part: () => Element | null;
  /** Whether scripts run the part: a machine made then never shows links. */
  readonly isScripted: () => boolean;
};

/**
 * One of the core's machines, for as long as its provider: created as the
 * host first reads it, observed once the host has drawn and while it is
 * connected, handed the words and the configuration that changed before each
 * drawing, and answered where it asks for focus.
 */
export default class MachineController<
  TConfig extends object,
  TMachine extends HeldMachine<TConfig>,
> implements ReactiveController
{
  private held:
    | {
        readonly machine: TMachine;
        scope: RootValue;
        config: TConfig;
      }
    | undefined;
  private release: (() => void) | undefined;

  constructor(
    private readonly host: ReactiveElement,
    private readonly create: (scope: RootValue, config: TConfig) => TMachine,
    private readonly options: Options<TConfig>,
  ) {
    host.addController(this);
  }

  /** The machine of the provider in force; undefined while the part waits. */
  get machine(): TMachine | undefined {
    const scope = this.options.scope();
    if (scope === undefined) {
      this.drop();
      return undefined;
    }
    if (this.held?.scope.provider !== scope.provider) {
      this.drop();
      const config = this.options.config();
      this.held = { machine: this.create(scope, config), scope, config };
      if (this.options.isScripted()) {
        // One that is made once scripts run says so before it is drawn, or
        // its first drawing would show links for a moment.
        this.held.machine.observe()();
      }
    }
    return this.held.machine;
  }

  /** New words and configuration, before a drawing and never during one. */
  hostUpdate(): void {
    const { machine, held } = this;
    const scope = this.options.scope();
    if (machine === undefined || held === undefined || scope === undefined) {
      return;
    }
    const config = this.options.config();
    if (held.scope !== scope || held.config !== config) {
      const { messages, names, announcer } = scope;
      held.scope = scope;
      held.config = config;
      machine.update({ messages, names, announcer, ...config });
    }
  }

  /** After the drawing: a first one over a server's page shows its links. */
  hostUpdated(): void {
    const { machine } = this;
    if (machine === undefined || !this.host.isConnected) {
      return;
    }
    if (this.release === undefined) {
      const stop = machine.state.subscribe(() => this.host.requestUpdate());
      const rest = machine.observe();
      this.release = () => {
        stop();
        rest();
      };
    }
    const { focus } = machine.state.get() as {
      readonly focus?: FocusTarget | null;
    };
    const part = this.options.part();
    if (focus != null) {
      if (part !== null) {
        moveFocus(part, focus, this.options);
      }
      machine.focused?.();
    }
  }

  hostConnected(): void {
    if (this.host.hasUpdated) {
      this.host.requestUpdate();
    }
  }

  hostDisconnected(): void {
    this.rest();
  }

  private rest(): void {
    this.release?.();
    this.release = undefined;
  }

  private drop(): void {
    this.rest();
    this.held = undefined;
  }
}
