import {
  assertInvariant,
  createFilters,
  type Filters,
  type FiltersConfig,
} from "@canonical/dataviews-core/bindings";
import type { ReactiveController, ReactiveElement } from "lit";
import type { RootScope } from "../context/rootContext.js";
import watchGroup from "../focus/watchGroup.js";
import MachineController from "./MachineController.js";

/** The filters form's machine, whose "More filters" outlives its provider. */
export default class FiltersController implements ReactiveController {
  private readonly controller: MachineController<
    Pick<FiltersConfig, "primary">,
    Filters
  >;
  private config: Pick<FiltersConfig, "primary"> = {};
  private isOpen = false;
  private hasDrawn = false;

  constructor(
    private readonly host: ReactiveElement,
    scope: () => RootScope | undefined,
    readPrimary: () => readonly string[] | undefined,
  ) {
    this.controller = new MachineController(
      host,
      (context, { primary }: Pick<FiltersConfig, "primary">) => {
        const { inputs } = context;
        const filters = createFilters(context, { inputs, primary });
        if (this.isOpen) {
          filters.setMoreOpen(true);
        }
        return filters;
      },
      {
        scope,
        config: () => {
          const primary = readPrimary();
          if (primary !== this.config.primary) {
            this.config = { primary };
          }
          return this.config;
        },
        // Focus moves in the whole form, the refusals too, and is watched in
        // the group of controls alone.
        part: () => host.renderRoot.querySelector(".data-views-filters"),
        watch: (form, machine) =>
          watchGroup(
            assertInvariant(form.querySelector(".group"), "a drawn form"),
            machine,
          ),
      },
    );
    host.addController(this);
  }

  get machine(): Filters | undefined {
    return this.controller.machine;
  }

  hostUpdated(): void {
    const { machine } = this.controller;
    if (machine === undefined) {
      return;
    }
    if (!this.hasDrawn) {
      this.hasDrawn = true;
      // A reader may open it before scripts run.
      const more = this.host.renderRoot.querySelector("details.more");
      if (more?.hasAttribute("open")) {
        machine.setMoreOpen(true);
      }
    }
    this.isOpen = machine.state.get().more?.open === true;
  }
}
