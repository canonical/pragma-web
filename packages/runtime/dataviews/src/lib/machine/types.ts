/**
 * What every machine of a part shares: the context it is built from, the
 * shape it answers with, and where it asks for focus.
 */

import type { Announcer } from "../announcer/index.js";
import type { SuggestedFacets } from "../clauses/index.js";
import type { ResolvedLabels } from "../labels/index.js";
import type { DataViewsMessages } from "../messages/index.js";
import type { ReadonlyChannel } from "../observable/index.js";
import type { DataViewsProvider } from "../provider/index.js";
import type { Count, SourceRefusal } from "../result/index.js";
import type { RowRecord } from "../rows/index.js";
import type { Schema, SchemaFieldDefinition } from "../schema/index.js";
import type { SourceCapabilities } from "../source/index.js";
import type { QueryGroup } from "../store/index.js";

/**
 * What every machine is built from: the provider, and the root's words. A
 * machine reads the provider's host itself, so no binding does.
 *
 * A table or a pagination given its own `provider` builds a context of its
 * own; without one it takes the root's. With neither, a binding throws, or
 * waits where a provider may arrive later.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type BindingContext<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
  TWords = string,
> = {
  readonly provider: DataViewsProvider<TFields, TRow>;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
  /**
   * Who speaks for the part. A machine reads it as it speaks, so a part that
   * opens a modal dialog hands over the dialog's own with `update`, since the
   * page's region cannot be heard meanwhile, and gives the page's back after.
   */
  readonly announcer: Pick<Announcer<TWords>, "announce">;
};

/** The words a machine is given, which can change under it. */
type MachineWords<TWords = string> = Pick<
  BindingContext<readonly SchemaFieldDefinition[], RowRecord, TWords>,
  "messages" | "names" | "announcer"
>;

/**
 * The shape and the rules of every machine: `createX(context, config)`.
 *
 * 1. **What did not change keeps its identity.** A state holds the same
 *    object for every member whose content is the same, down to one clause or
 *    one option, so a component that compares by identity redraws alone. A
 *    change that leaves the whole state the same publishes nothing: sorting,
 *    a refresh and a selected row never wake the query bar. A column, which
 *    may hold a framework's own objects, is compared by identity.
 * 2. **One command is one publication,** whatever it moved.
 * 3. **`observe()` reads first.** Building a machine subscribes to nothing.
 *    Observing it subscribes, then reads what moved while nobody observed,
 *    and publishes if anything did. What was missed is shown, not announced.
 * 4. **A second observer shares the first's subscriptions:** nothing is
 *    published or said twice, and the last one to stop ends them. An edit
 *    under way is kept from stop to start, unless its clause left meanwhile.
 *    Words that still waited for a result when the last one stopped are
 *    never said.
 * 5. **Links are for a page without scripts.** Every `href` of a control that
 *    becomes a button is null once the machine was observed, so a binding
 *    draws a link where there is one, and a button otherwise. Where `spellHref`
 *    spells them, the state's `linked` says whether it does.
 * 6. **Words and configuration are followed** with `update`. It keeps the
 *    edit under way, and by rule 1 handing over the same content again, as
 *    each render may, costs nothing.
 *
 * React reads `state` with `useSyncExternalStore`, Svelte with
 * `createSubscriber`, Lit with a controller.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Machine<
  TState,
  TConfig extends object = object,
  TWords = string,
> = {
  readonly state: ReadonlyChannel<TState>;
  /** Start, on mount. Its answer stops this observer, once. */
  readonly observe: () => () => void;
  /** Take new words, or a new configuration. */
  readonly update: (next: Partial<MachineWords<TWords> & TConfig>) => void;
};

/**
 * Where focus goes after a command. A machine says where, and never reads the
 * DOM: `moveFocus` of `./focus` moves it, and `watchFocus` tells the machine
 * that focus arrived or left. Null while nothing asks.
 *
 * An id names a control, or what holds some: then the first inside that can
 * take focus does.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FocusTarget =
  /** A control, by the id its machine gives it. */
  | { readonly kind: "control"; readonly id: string }
  /** The first of these still on the page and enabled. */
  | { readonly kind: "first"; readonly ids: readonly string[] }
  /** The next tab stop past the part, in that direction. */
  | { readonly kind: "beyond"; readonly direction: "forward" | "backward" };

/** What a machine that moves focus adds. */
export type FocusState = { readonly focus: FocusTarget | null };

/** How a binding answers a machine that asked for focus. */
export type FocusCommands = {
  /** The request was handled, whether or not focus moved: do not repeat it. */
  readonly focused: () => void;
};

/** What a machine is made of: what it reads, and what it follows. */
export type MachineCoreConfig<TState> = {
  /** The state, read afresh from the store and the machine's own edit. */
  readonly read: () => TState;
  /** Subscribe to what the state is read from; its answer stops it. */
  readonly follow: () => () => void;
  /** Take in what moved while nobody observed, saying none of it. */
  readonly catchUp: () => void;
  /** The last observer left. */
  readonly rest: () => void;
  /**
   * The state to publish in place of the one that stands: that one itself
   * where nothing changed. By its content, unless a state holds objects
   * that must be handed on whole.
   */
  readonly keep?: ((previous: TState, next: TState) => TState) | undefined;
};

/** What every machine is built on: the rules `Machine` promises, once. */
export type MachineCore<TState> = Pick<Machine<TState>, "state" | "observe"> & {
  /** Read the state again, and publish it where its content changed. */
  readonly publish: () => void;
  /** Make a command: whatever it moves is published once, as it ends. */
  readonly command: <TArgs extends readonly unknown[], TResult>(
    run: (...args: TArgs) => TResult,
  ) => (...args: TArgs) => TResult;
  /** Whether a command is under way. */
  readonly isCommanding: () => boolean;
  /** Whether anyone ever observed: a page without scripts never does. */
  readonly wasObserved: () => boolean;
};

/** Words that wait for a command's result, and say its count. */
export type CountedWords = (count: Count) => string;

/** What says a command's outcome once its result is counted. */
export type Outcome = {
  /** Say these words with the count, now or as the result lands. */
  readonly say: (words: CountedWords) => void;
  /** The answer moved: say what waited for it. */
  readonly settle: () => void;
  /** Say nothing of what waits. */
  readonly drop: () => void;
};

/** The words a machine shows and says, and the schema they are read over. */
export type ScopeWords = {
  readonly schema: Schema<readonly SchemaFieldDefinition[]>;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
};

/** What a machine over the query reads it from, and speaks with. */
export type MachineScope = {
  readonly group: QueryGroup;
  readonly schema: ScopeWords["schema"];
  readonly capabilities: SourceCapabilities;
  readonly outcome: Outcome;
  /** The words as they were handed over last. */
  readonly readWords: () => ScopeWords;
  readonly readFacets: () => SuggestedFacets;
  readonly say: (text: string) => void;
  readonly sayRefusals: (refusals: readonly SourceRefusal[]) => void;
  /** Say what became of a clause, with the count once its result lands. */
  readonly sayClause: (
    kind: "clauseAdded" | "clauseChanged" | "clauseRemoved",
    clause: string,
  ) => void;
  readonly update: (next: Partial<MachineWords>) => void;
};
