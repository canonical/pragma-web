import {
  type BindingContext,
  createMachine,
  type FocusTarget,
} from "../machine/index.js";
import type { SortTerm } from "../query/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import createSortControls from "./createSortControls.js";
import type { SortChange, SortPanel } from "./types.js";

/** The panel's control that has focus, and the place of its term. */
type HeldControl = {
  readonly change: PanelChange;
  readonly place: number;
};

/** A change one of the panel's controls makes. */
type PanelChange = Extract<SortChange, { readonly kind: "move" | "remove" }>;

/** The three changes the panel offers of one term. */
const listPanelChanges = (field: string): readonly PanelChange[] => [
  { kind: "move", field, offset: -1 },
  { kind: "move", field, offset: 1 },
  { kind: "remove", field },
];

/** The id of the panel's control that makes a change. */
const spellControlId = (change: PanelChange): string => {
  if (change.kind === "remove") return `${change.field}:remove`;
  return `${change.field}:${change.offset === -1 ? "up" : "down"}`;
};

/** Whether the panel shows the control of a change, and it does something. */
const isOffered = (sort: readonly SortTerm[], change: PanelChange): boolean => {
  const place = sort.findIndex(({ field }) => field === change.field);
  if (place === -1) return false;
  return change.kind === "remove" || place + change.offset in sort;
};

/**
 * The controls to ask for focus once the ordering moved: the one that had
 * it, the term it was of, the term now in its place, the panel.
 */
const listFocusIds = (
  { change, place }: HeldControl,
  sort: readonly SortTerm[],
): readonly string[] => {
  if (sort.some(({ field }) => field === change.field)) {
    const ids = [spellControlId(change), `${change.field}:remove`, "panel"];
    return [...new Set(ids)];
  }
  const near = sort.at(Math.min(place, sort.length - 1));
  return near === undefined ? ["panel"] : [`${near.field}:remove`, "panel"];
};

/**
 * Create the machine of a table's sort panel: the ordering as
 * `createSortControls` holds it, and where focus goes as terms move or leave,
 * by a control of the panel or by a change made elsewhere.
 *
 * @note Impure: commands write the query and speak through the announcer.
 *
 * @param context - The provider, and the root's words.
 * @returns The machine.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createSortPanel<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(context: BindingContext<TFields, TRow>): SortPanel {
  const controls = createSortControls(context);
  const { query } = context.provider.store;
  let focus: FocusTarget | null = null;
  let held: HeldControl | null = null;

  const readSort = (): readonly SortTerm[] => query.state.get().slice.sort;
  const holdControl = (change: PanelChange): HeldControl => ({
    change,
    place: readSort().findIndex(({ field }) => field === change.field),
  });
  const askFocus = (control: HeldControl): void => {
    focus = { kind: "first", ids: listFocusIds(control, readSort()) };
  };
  /** Take in a change made elsewhere, which can take the focused control. */
  const followFocus = (): void => {
    if (held === null) return;
    if (isOffered(readSort(), held.change)) {
      held = holdControl(held.change);
      return;
    }
    askFocus(held);
    held = null;
  };

  const machine = createMachine({
    read: () => ({ ...controls.state.get(), focus }),
    follow: () => {
      const stopObserving = controls.observe();
      const stopHearing = controls.state.subscribe(() => {
        followFocus();
        machine.publish();
      });
      return () => {
        stopHearing();
        stopObserving();
      };
    },
    catchUp: () => {
      // Nobody has focus in a control that was not there.
      held = null;
      focus = null;
    },
    rest: () => {},
  });

  return {
    state: machine.state,
    observe: machine.observe,
    update: machine.command(controls.update),
    change: machine.command((change: SortChange): void => {
      const pressed =
        change.kind === "move" || change.kind === "remove"
          ? holdControl(change)
          : null;
      controls.change(change);
      if (pressed !== null && controls.state.get().refusal === null) {
        askFocus(pressed);
      }
    }),
    spellHref: controls.spellHref,
    dismissRefusal: machine.command(controls.dismissRefusal),
    arrive: machine.command((controlId: string): void => {
      const change = readSort()
        .flatMap(({ field }) => listPanelChanges(field))
        .find((one) => spellControlId(one) === controlId);
      held = change === undefined ? null : holdControl(change);
    }),
    leave: machine.command((): void => {
      held = null;
    }),
    focused: machine.command((): void => {
      focus = null;
    }),
  };
}
