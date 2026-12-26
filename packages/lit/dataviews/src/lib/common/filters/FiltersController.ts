import {
  createFilters,
  type Filters,
  type FiltersConfig,
  type FiltersState,
} from "@canonical/dataviews-core/bindings";
import type { ReactiveController, ReactiveElement } from "lit";
import type { RootValue } from "../context/types.js";
import FocusWatchController from "../controllers/FocusWatchController.js";
import FormResetController from "../controllers/FormResetController.js";
import MachineController from "../controllers/MachineController.js";

/** What the form's machine takes that can change under it. */
type Config = Pick<FiltersConfig, "primary">;

type Options = {
  /** What the form is built from; undefined while its host waits. */
  readonly scope: () => RootValue | undefined;
  /** The fields that always show; the same content keeps the machine's. */
  readonly primary: () => readonly string[] | undefined;
  /** The form, once drawn: `renderFiltersForm`'s root. */
  readonly form: () => Element | null;
  /** Whether scripts run the host. */
  readonly isScripted: () => boolean;
};

/**
 * One filters form of a host: its machine over the root's own records, the
 * focus of its controls told to it at once, every filter cleared as the form
 * is reset, and "More filters" kept as the reader left it, when scripts take
 * over and under another provider.
 */
export default class FiltersController implements ReactiveController {
  private readonly held: MachineController<Config, Filters>;
  private config: Config = {};
  /** Whether "More filters" was open as last drawn. */
  private wasOpen = false;
  private tookOver = false;

  constructor(
    private readonly host: ReactiveElement,
    private readonly options: Options,
  ) {
    this.held = new MachineController(
      host,
      (scope: RootValue, config: Config) => {
        const machine = createFilters(scope, {
          inputs: scope.inputs,
          ...config,
        });
        // Open under another provider before it is drawn: closed for a
        // moment, the platform would tell of a toggle, and close it.
        if (this.wasOpen) {
          machine.setMoreOpen(true);
        }
        return machine;
      },
      {
        scope: options.scope,
        config: () => this.readConfig(),
        part: options.form,
        isScripted: options.isScripted,
      },
    );
    // Told at once: what is typed must apply before a press elsewhere lands.
    new FocusWatchController(
      host,
      () => options.form()?.querySelector(":scope > .group") ?? null,
      {
        arrive: (id) => this.machine?.arrive(id),
        leave: () => this.machine?.leave(),
      },
      { atOnce: true },
    );
    new FormResetController(
      host,
      (form) => form === options.form(),
      () => this.clear(),
    );
    // After the machine's own controller: it has observed by then.
    host.addController(this);
  }

  /** The machine, whose commands the controls run; undefined while waiting. */
  get machine(): Filters | undefined {
    return this.held.machine;
  }

  /** What the form shows; undefined while its host waits. */
  get state(): FiltersState | undefined {
    return this.held.machine?.state.get();
  }

  hostUpdated(): void {
    const { machine } = this;
    const form = this.options.form();
    if (machine === undefined || form === null) {
      return;
    }
    if (!this.tookOver) {
      // A reader may have opened it before scripts ran.
      this.tookOver = true;
      if (form.querySelector<HTMLDetailsElement>(".more")?.open === true) {
        machine.setMoreOpen(true);
      }
    }
    this.wasOpen = machine.state.get().more?.open === true;
  }

  /** Clear every filter in one step, and what is typed and does not apply. */
  private clear(): void {
    const scope = this.options.scope();
    if (scope === undefined) {
      return;
    }
    scope.provider.store.query.clear(["filter"]);
    for (const operators of Object.values(scope.inputs.handles)) {
      for (const { state, clear } of Object.values(operators)) {
        if (state.get().feedback.status !== "none") {
          clear();
        }
      }
    }
  }

  /** The same object while the fields marked are the same, in order. */
  private readConfig(): Config {
    const primary = this.options.primary();
    if (JSON.stringify(primary) !== JSON.stringify(this.config.primary)) {
      this.config = { primary };
    }
    return this.config;
  }
}
