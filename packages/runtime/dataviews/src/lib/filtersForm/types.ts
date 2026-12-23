/**
 * The filters form as data: a control per field and operator the source
 * offers or the query holds, what each says and does, and which stand under
 * "More filters". Text applies as it is typed, through the records of
 * `createFilterInputs`.
 */

import type {
  FilterHandle,
  FilterInputs,
  TextFilterOperator,
} from "../filter/index.js";
import type { ResolvedLabels } from "../labels/index.js";
import type { FocusCommands, FocusState, Machine } from "../machine/index.js";
import type { DataViewsMessages } from "../messages/index.js";
import type {
  PredicateEdit,
  PredicateOperand,
  PredicateOperator,
  PredicateRef,
} from "../query/index.js";
import type { Facet } from "../result/index.js";
import type { FieldKind, SchemaFieldDefinition } from "../schema/index.js";
import type { QueryGroup } from "../store/index.js";
import type { HiddenField } from "../wire/index.js";

/** A button that is a link until scripts run. */
type FiltersAction = {
  readonly id: string;
  readonly label: string;
  /** Where it leads until scripts run; null after, or without an address. */
  readonly href: string | null;
};

/** One further conjunct at a control's address: read-only, with its Clear. */
type FurtherFilter = {
  readonly id: string;
  readonly label: string;
  readonly clear: FiltersAction;
  /** What a GET form submits for it; `name` is null without an address. */
  readonly name: string | null;
  readonly values: readonly string[];
};

/** What every control says, whatever its field's kind. */
type FiltersControlBase = {
  /** Its own id, and its input's where it has one. */
  readonly id: string;
  /** What names it: the legend of a group, the label of an input. */
  readonly label: string;
  /**
   * What a GET form submits it as; null without an address. Radios group by
   * their name, so where it is null give them one of your own once scripts
   * run: submitted before, it would reach the address.
   */
  readonly name: string | null;
  /** The conjuncts it does not edit, each drawn after it. */
  readonly further: readonly FurtherFilter[];
};

/** One checkbox of a set, or one radio of a presence field. */
type FiltersOption = {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly checked: boolean;
  /** The source no longer offers it, so it may only be removed. */
  readonly disabled: boolean;
  /** How many records it finds, in words; null where nobody counted. */
  readonly count: string | null;
};

/** What a typed control holds. */
type FiltersInput = {
  readonly value: string;
  /** The source no longer offers it, so it may only be cleared. */
  readonly readOnly: boolean;
  /** Whether what is typed does not apply. */
  readonly invalid: boolean;
  /** For a status region: why it does not apply, or what is missing. */
  readonly message: string | null;
  /**
   * Removes what applies; null while nothing does. Before scripts run, the
   * emptied input submits nothing, so it has no link: hide it until then.
   */
  readonly clear: { readonly id: string; readonly label: string } | null;
};

/**
 * One control of the filters form, by its field's kind. The kinds are a
 * closed set, so a `switch` is complete.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FiltersControl = FiltersControlBase &
  (
    | {
        readonly kind: Extract<FieldKind, "choices">;
        readonly options: readonly FiltersOption[];
        /** Turns any-of into none-of and back; null where it cannot. */
        readonly switch: FiltersAction | null;
      }
    | {
        readonly kind: Extract<FieldKind, "presence">;
        readonly choices: readonly FiltersOption[];
      }
    | (FiltersInput & {
        readonly kind: Extract<FieldKind, "number" | "date">;
        /** The native field: text for a number that is typed with its unit. */
        readonly type: "number" | "date" | "text";
        readonly min: number | null;
        readonly max: number | null;
        /** The least or the greatest value a record holds, or null. */
        readonly hint: string | null;
      })
    | (FiltersInput & {
        readonly kind: Extract<FieldKind, "text">;
        /**
         * How the text matches; null where there is one way, and until
         * scripts run: before, it could not rename the input.
         */
        readonly match: {
          readonly id: string;
          readonly label: string;
          readonly current: TextFilterOperator;
          readonly options: readonly {
            readonly operator: TextFilterOperator;
            readonly label: string;
            /** Another control of the field has it. */
            readonly disabled: boolean;
          }[];
        } | null;
      })
  );

/**
 * What the filters form shows.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FiltersState = FocusState & {
  /**
   * The group's id: focus falls back to it when a control goes, so it takes
   * focus from code.
   */
  readonly groupId: string;
  /** The controls that show: the primary fields' first, then the rest. */
  readonly controls: readonly FiltersControl[];
  /**
   * The controls under "More filters"; null where there is no such part. One
   * restricted while it is open stays inside until it closes.
   */
  readonly more: {
    readonly open: boolean;
    readonly controls: readonly FiltersControl[];
  } | null;
  /** What a followed link asked for and did not get. */
  readonly refusals: readonly {
    readonly id: string;
    /** What was refused, and why. */
    readonly text: string;
    /** Takes it out of the address; null where it held nothing back. */
    readonly clear: FiltersAction | null;
  }[];
  /**
   * What the GET form carries beside its controls. Null without an address:
   * nothing submits then, and scripts alone filter.
   */
  readonly hidden: readonly HiddenField[] | null;
};

/**
 * What `createFilters` takes beside the context.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FiltersConfig<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
> = {
  /**
   * The root's records, from `createFilterInputs`, which the root observes.
   * They are the root's, so an application's own control shares them.
   */
  readonly inputs: Pick<
    FilterInputs<TFields>,
    "handles" | "changes" | "endSessions"
  >;
  /**
   * The fields that always show, in order; every other one stands under "More
   * filters" until it is restricted. Without any, every field shows.
   */
  readonly primary?: readonly string[] | undefined;
};

/**
 * The filters form: what each control does to the query, text that applies as
 * it is typed, where each control stands, and where focus goes when one
 * leaves. An emptied input removes nothing: its Clear does.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Filters = Machine<FiltersState, Pick<FiltersConfig, "primary">> &
  FocusCommands & {
    /** A checkbox, a radio, a switch or a Clear was chosen. */
    readonly choose: (controlId: string) => void;
    /**
     * Text changed. `readable` is false where a native field holds a part
     * that is no value yet: it reads as empty, and nothing is edited.
     */
    readonly type: (
      controlId: string,
      text: string,
      readable?: boolean,
    ) => void;
    /** How a text matches was chosen: text that applies moves to it. */
    readonly match: (matchId: string, operator: TextFilterOperator) => void;
    /** "More filters" opened or closed, by its summary or by the platform. */
    readonly setMoreOpen: (open: boolean) => void;
    /** The form was submitted: the next text typed is a new step of history. */
    readonly submit: () => void;
    /**
     * Focus is on a control. What was typed in the one before is one step of
     * history, and a presence field that has focus keeps its place.
     */
    readonly arrive: (controlId: string) => void;
    /** Focus left the controls. */
    readonly leave: () => void;
  };

/** What one of the form's controls does, by the control's id. */
export type FiltersAct = { readonly id: string } & (
  | {
      readonly kind: "set";
      readonly handle: Pick<FilterHandle<unknown>, "set" | "clear">;
      /**
       * What it sets, or null to remove the filter. Worked out as it is
       * chosen: a set has one for each of its options.
       */
      readonly readOperands: () => readonly PredicateOperand[] | null;
      /** The control that focus goes to, or null to leave it. */
      readonly focus: string | null;
    }
  | {
      readonly kind: "edit";
      readonly edit: PredicateEdit;
      readonly focus: string;
    }
  | {
      readonly kind: "forget";
      readonly parameter: string;
      readonly focus: string;
    }
  | {
      readonly kind: "type";
      readonly handle: Pick<FilterHandle<unknown>, "edit">;
    }
  | {
      readonly kind: "match";
      readonly field: string;
      /** The text that applies, or null while none does. */
      readonly standing: {
        readonly ref: PredicateRef;
        readonly operands: readonly PredicateOperand[];
      } | null;
    }
);

/** The definition of a field of these kinds. */
export type FieldOf<TKind extends FieldKind> = Extract<
  SchemaFieldDefinition,
  { readonly kind: TKind }
>;

/** What one field's controls are presented from. */
export type FiltersScene<
  TDefinition extends SchemaFieldDefinition = SchemaFieldDefinition,
> = {
  readonly definition: TDefinition;
  readonly label: string;
  readonly offered: readonly PredicateOperator[];
  /** The root's record for one operator of the field. */
  readonly findHandle: <TApplied>(
    operator: PredicateOperator,
  ) => FilterHandle<TApplied>;
  readonly group: Pick<QueryGroup, "state" | "spellHref">;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
  readonly hasHref: boolean;
  /** Whether scripts ran: links are for before. */
  readonly isScripted: boolean;
  /** The facet that answers the filters and search that apply, or null. */
  readonly facet: Facet | null;
  /** The server's options, as every result so far listed them. */
  readonly serverOptions: readonly string[];
  /** Whether the field shows for its one restriction, and leaves with it. */
  readonly isShownByOne: boolean;
  /** Whether focus is in the field's presence control, which stays then. */
  readonly isHeld: boolean;
  /** The operator last chosen for the field's text, or null. */
  readonly match: TextFilterOperator | null;
};

/** Some of the form's controls, and what each part of them does. */
export type PresentedControls = {
  readonly controls: readonly FiltersControl[];
  readonly acts: readonly FiltersAct[];
};
