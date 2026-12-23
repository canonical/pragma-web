import type { FocusTarget, Machine } from "@canonical/dataviews-core/bindings";
import {
  type FocusListener,
  moveFocus,
  type MoveFocusOptions,
  watchFocus,
  type WatchFocusOptions,
} from "@canonical/dataviews-core/focus";
import { isServer, type ReactiveController, type ReactiveElement } from "lit";
import type { RootScope } from "../context/rootContext.js";
import returnFocus from "../focus/returnFocus.js";

/** What some machines also do; each is looked for on the machine itself. */
type Focusing = Partial<FocusListener> & { readonly focused?: () => void };

type Options<TConfig> = MoveFocusOptions &
  WatchFocusOptions & {
    readonly scope: () => RootScope | undefined;
    /** What the machine takes beside the scope: the same object until it moves. */
    readonly config: () => TConfig;
    /** What the machine's controls are in; the host when left out. */
    readonly part?: () => Element | null;
    /** How focus is watched, where the core's own watch does not suit. */
    readonly watch?: typeof watchFocus;
  };

const isListener = (
  machine: Partial<FocusListener>,
): machine is FocusListener =>
  machine.arrive !== undefined && machine.leave !== undefined;

/** One listener a shadow root, however many machines its element has. */
const returning = new WeakSet<ReactiveElement>();

/**
 * One of the core's machines, for as long as its provider: read as the host
 * draws, observed while the host is connected and has drawn once, handed the
 * words and the config that moved, and served its focus both ways.
 */
export default class MachineController<
  TConfig extends object,
  TMachine extends Machine<object, TConfig>,
> implements ReactiveController
{
  private held:
    | {
        readonly machine: TMachine;
        scope: RootScope;
        config: TConfig;
      }
    | undefined;
  private release: (() => void) | undefined;
  private watched:
    | { readonly part: Element; readonly stop: () => void }
    | undefined;
  private stopReturning: (() => void) | undefined;
  /** The control with the focus as the host draws, which may replace it. */
  private focused: string | undefined;

  constructor(
    private readonly host: ReactiveElement,
    private readonly create: (scope: RootScope, config: TConfig) => TMachine,
    private readonly options: Options<TConfig>,
  ) {
    host.addController(this);
  }

  /** The machine, with the words and the config in force. */
  get machine(): TMachine | undefined {
    const scope = this.options.scope();
    if (scope === undefined) {
      this.drop();
      return undefined;
    }
    const config = this.options.config();
    if (this.held?.scope.provider !== scope.provider) {
      this.drop();
      this.held = { machine: this.create(scope, config), scope, config };
      if (this.host.hasUpdated) {
        // Scripts run by now: one that replaces another says so before it is
        // drawn, or links and what waits for scripts show for a moment.
        this.held.machine.observe()();
      }
      return this.held.machine;
    }
    const { held } = this;
    if (held.scope !== scope || held.config !== config) {
      const { messages, names, announcer } = scope;
      held.scope = scope;
      held.config = config;
      held.machine.update({ messages, names, announcer, ...config });
    }
    return held.machine;
  }

  get state(): ReturnType<TMachine["state"]["get"]> | undefined {
    return this.machine?.state.get() as
      | ReturnType<TMachine["state"]["get"]>
      | undefined;
  }

  hostConnected(): void {
    if (isServer) {
      return;
    }
    const { host } = this;
    const { renderRoot: root } = host;
    if (root instanceof ShadowRoot && !returning.has(host)) {
      returning.add(host);
      this.stopReturning = returnFocus(root);
    }
    // Not observed before the first draw, which must be the server's: a
    // machine that was observed gives no links.
    if (host.hasUpdated) {
      host.requestUpdate();
    }
  }

  hostUpdate(): void {
    const active = (this.host.renderRoot as ShadowRoot).activeElement;
    const part = this.readPart();
    this.focused =
      active != null && (part === this.host || part?.contains(active))
        ? active.closest<HTMLElement>("[data-control]")?.dataset["control"]
        : undefined;
  }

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
    const part = this.readPart();
    this.watch(machine, part);
    if (part !== null) {
      this.serveFocus(machine, part);
    }
  }

  hostDisconnected(): void {
    this.rest();
    if (this.stopReturning !== undefined) {
      this.stopReturning();
      this.stopReturning = undefined;
      returning.delete(this.host);
    }
  }

  /** Watching stops first: a machine is told nothing once it rests. */
  private rest(): void {
    this.watched?.stop();
    this.watched = undefined;
    this.release?.();
    this.release = undefined;
  }

  private drop(): void {
    this.rest();
    this.held = undefined;
  }

  private readPart(): Element | null {
    return this.options.part === undefined ? this.host : this.options.part();
  }

  private watch(
    machine: TMachine & Partial<FocusListener>,
    part: Element | null,
  ): void {
    if (part === (this.watched?.part ?? null) || !isListener(machine)) {
      return;
    }
    this.watched?.stop();
    this.watched =
      part === null
        ? undefined
        : {
            part,
            stop: (this.options.watch ?? watchFocus)(
              part,
              machine,
              this.options,
            ),
          };
  }

  private serveFocus(machine: TMachine & Focusing, part: Element): void {
    const { focus } = machine.state.get() as {
      readonly focus?: FocusTarget | null;
    };
    if (focus != null) {
      moveFocus(part, focus, this.options);
      machine.focused?.();
    } else if (this.focused !== undefined) {
      // A node moved among its siblings loses it, and so does a link drawn
      // again as a button.
      moveFocus(
        part,
        { kind: "control", id: this.focused },
        { onlyIfLost: true },
      );
    }
  }
}
