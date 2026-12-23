import type { FocusTarget, Machine } from "@canonical/dataviews-core/bindings";
import { isServer, type ReactiveController, type ReactiveElement } from "lit";
import type { RootScope } from "../context/rootContext.js";
import findFlatParent from "../focus/findFlatParent.js";
import isInside from "../focus/isInside.js";
import moveFocus, { findControl, focusControl } from "../focus/moveFocus.js";
import readActiveElement from "../focus/readActiveElement.js";
import returnFocus from "../focus/returnFocus.js";

/** What some machines also do; each is looked for on the machine itself. */
type Focusing = {
  readonly focused?: () => void;
  readonly arrive?: (controlId: string) => void;
  readonly leave?: (controlId: string) => void;
};

type Options<TConfig> = {
  readonly scope: () => RootScope | undefined;
  /** What the machine takes beside the scope: the same object until it moves. */
  readonly config: () => TConfig;
  /** What the machine's controls are in; the host when left out. */
  readonly part?: () => Element | null;
  /** Move the focus only where a redraw lost it. */
  readonly onlyIfLost?: boolean;
  /** Say each control the focus leaves, not only when it leaves the part. */
  readonly leavesControls?: boolean;
};

const isFocusLost = (active: Element | null): boolean =>
  active === null || active === document.body;

/** The nearest control around an element, and its id. */
const readControlId = (element: Element | null): string | null => {
  let at = element;
  while (at !== null) {
    const id = at.getAttribute("data-control");
    if (id !== null) {
      return id;
    }
    at = findFlatParent(at);
  }
  return null;
};

/** One listener a shadow root, however many machines its element has. */
const returning = new WeakMap<ReactiveElement, object>();

/**
 * One of the core's machines, for as long as its provider: read as the host
 * draws, observed while the host is connected and has drawn once, handed the
 * words and the config that moved, and served its focus both ways.
 */
export default class MachineController<
  TConfig extends object,
  TMachine extends Machine<
    { readonly focus?: FocusTarget | null },
    TConfig
  >,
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
  private listening: AbortController | undefined;
  private pressing: AbortController | undefined;
  /** What has the focus as the host draws, which may move it or draw another. */
  private focused: { readonly element: Element; readonly id: string } | null =
    null;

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
    this.listen();
    // Not before the first draw, which must be the server's: a machine that
    // was observed gives no links.
    if (this.host.hasUpdated) {
      this.host.requestUpdate();
    }
  }

  hostUpdate(): void {
    const active = readActiveElement();
    const part = this.readPart();
    const id = readControlId(active);
    this.focused =
      part !== null && active !== null && id !== null && isInside(active, part)
        ? { element: active, id }
        : null;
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
      // Observing publishes nothing, yet takes the links away.
      this.host.requestUpdate();
    }
    this.serveFocus(machine);
  }

  hostDisconnected(): void {
    this.release?.();
    this.release = undefined;
    this.listening?.abort();
    this.listening = undefined;
    this.pressing?.abort();
    this.pressing = undefined;
  }

  private drop(): void {
    this.release?.();
    this.release = undefined;
    this.held = undefined;
  }

  private readPart(): Element | null {
    return this.options.part === undefined ? this.host : this.options.part();
  }

  private serveFocus(machine: TMachine): void {
    const target = machine.state.get().focus ?? null;
    const part = this.readPart();
    const active = readActiveElement();
    if (part !== null) {
      const isLost = isFocusLost(active);
      if (target !== null) {
        const isHere = !this.options.onlyIfLost && isInside(active, part);
        if (isLost || isHere) {
          moveFocus(part, target);
        }
      } else if (isLost && this.focused !== null) {
        // A node moved among its siblings loses it, and so does a link drawn
        // again as a button.
        const { element, id } = this.focused;
        const same =
          element.isConnected && element instanceof HTMLElement
            ? element
            : findControl(part, [id]);
        if (same !== undefined) {
          focusControl(same);
        }
      }
    }
    if (target !== null) {
      (machine as Focusing).focused?.();
    }
  }

  private listen(): void {
    const root = this.host.renderRoot;
    if (this.listening !== undefined) {
      return;
    }
    this.listening = new AbortController();
    const { signal } = this.listening;
    // On the root: a move within it never reaches the host.
    root.addEventListener("focusin", () => this.report(), { signal });
    root.addEventListener(
      "focusout",
      (event) => this.follow(event as FocusEvent),
      { signal },
    );
    root.addEventListener("pointerdown", () => this.press(), {
      capture: true,
      signal,
    });
    if (root instanceof ShadowRoot && !returning.has(this.host)) {
      returning.set(this.host, this);
      const stop = returnFocus(root);
      signal.addEventListener("abort", () => {
        returning.delete(this.host);
        stop();
      });
    }
  }

  private report(): void {
    const machine = this.held?.machine as (TMachine & Focusing) | undefined;
    const part = this.readPart();
    if (
      machine?.arrive === undefined ||
      part === null ||
      this.release === undefined ||
      this.pressing !== undefined
    ) {
      return;
    }
    const active = readActiveElement();
    if (!isInside(active, part)) {
      this.leave(null);
      return;
    }
    const id = readControlId(active);
    if (id !== null) {
      machine.arrive(id);
    }
  }

  private leave(from: Element | null): void {
    const machine = this.held?.machine as (TMachine & Focusing) | undefined;
    if (this.release === undefined || machine?.leave === undefined) {
      return;
    }
    if (!this.options.leavesControls) {
      // Only a machine told of each control reads the id.
      machine.leave("");
      return;
    }
    const id = readControlId(from);
    if (id !== null) {
      machine.leave(id);
    }
  }

  private follow(event: FocusEvent): void {
    const [from] = event.composedPath();
    const to = event.relatedTarget;
    if (this.options.leavesControls) {
      this.leave(from instanceof Element ? from : null);
    } else if (to === null) {
      // The window lost it, or a moved control takes it back: a task later.
      setTimeout(() => this.report());
    } else if (this.pressing === undefined) {
      const part = this.readPart();
      if (part !== null && !(to instanceof Element && isInside(to, part))) {
        this.leave(null);
      }
    }
  }

  /**
   * A move during a press is told once the press ended: the machine could
   * otherwise take the pressed control from under the pointer.
   */
  private press(): void {
    const press = new AbortController();
    this.pressing?.abort();
    this.pressing = press;
    const end = (): void => {
      press.abort();
      // The click that ends a press runs first.
      setTimeout(() => {
        if (this.pressing === press) {
          this.pressing = undefined;
          this.report();
        }
      });
    };
    for (const type of ["pointerup", "pointercancel"]) {
      document.addEventListener(type, end, { signal: press.signal });
    }
  }
}
