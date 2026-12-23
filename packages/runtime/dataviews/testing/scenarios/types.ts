/**
 * One set of scenarios for every binding: what a scenario is, and the driver
 * through which one reaches a page.
 */

import type { KeyPress } from "../../src/lib/keyboard/index.js";
import type { DataViewsMessages } from "../../src/lib/messages/index.js";
import type { DataViewsProvider } from "../../src/lib/provider/index.js";
import type { SchemaFieldDefinition } from "../../src/lib/schema/index.js";

/** A control as assistive technology finds it. */
type ScenarioControl = {
  readonly role: string;
  /** Null matches any name. */
  readonly name: string | null;
};

/**
 * How a scenario reaches a page, as `createPageDriver` makes one of any
 * binding's. A scenario names a control by role and name only, never an
 * element or a selector, so a driver may search every shadow root and find the
 * focus inside one.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ScenarioDriver = {
  /**
   * The controls present with a role, and their states, each left out where
   * it does not apply: `description`, `in` (the names of the places around
   * it), `text`, `value`, `valueMin`, `valueMax`, `valueText`, `options`,
   * `checked`, `disabled`, `expanded`, `pressed`, `current`, `selected`,
   * `invalid`, `readonly`, `busy`, `sort`, `href`, `open`, `tabStop` and
   * `focused`. A disclosure is listed under `summary`.
   */
  readonly list: (
    role: string,
  ) => readonly (ScenarioControl & Readonly<Record<string, unknown>>)[];
  /**
   * The control with the focus; null where the focus is on none of the
   * parts. Throws where it is on something with no role to name.
   */
  readonly readFocus: () => ScenarioControl | null;
  /**
   * The text a reader sees, in reading order. What is only announced is left
   * out: a scenario reads that as `readAnnouncements`.
   */
  readonly readText: () => string;
  /**
   * Everything announced, in order. A live region speaks only of what changes
   * in it: words that arrive together with their region are not announced.
   */
  readonly readAnnouncements: () => readonly string[];
  /**
   * Put this text in place of a field's own, or choose the option it names.
   * A field reports what is typed as `input` at once, and as `change` when
   * the reader is done with it: on Enter, or as the focus leaves.
   */
  readonly type: (on: ScenarioControl, text: string) => void;
  /**
   * Press a control as a mouse does. Throws, as `pressKey` does, where a link
   * or a form would leave the page: once scripts run, a part keeps it.
   */
  readonly press: (on: ScenarioControl) => void;
  /**
   * Press a key where the focus is, or on a control that takes it first. A
   * `composing` key goes out as Safari sends the one that ends a composition:
   * `keyCode` 229, and `isComposing` false. One with a `direction` goes to a
   * page whose text runs that way.
   */
  readonly pressKey: (
    on: ScenarioControl | null,
    key: Pick<KeyPress, "key"> & Partial<KeyPress>,
  ) => void;
  readonly focus: (on: ScenarioControl) => void;
  readonly leave: () => void;
  readonly resize: (width: number) => void;
  /**
   * Scripts start, over a page mounted with `scripts: false`. Throws where
   * the page the scripts draw differs from the server's, in an attribute too.
   */
  readonly hydrate: () => void;
  readonly settle: () => Promise<void>;
  readonly dispose: () => void;
};

/**
 * One scenario: what a reader finds and does, and what must then hold.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Scenario = {
  /** A stable id: part, subject, number, such as "BAR.EDIT.4". */
  readonly id: string;
  readonly title: string;
  /** What the scenario is about: a part, or what several share. */
  readonly part: string;
  /**
   * Run it over a page the binding mounts; reject with what did not hold. A
   * scenario may mount twice over one provider: two pages side by side. A
   * part that refuses its provider fails the mount.
   */
  readonly run: (
    mount: (setup: {
      readonly provider: DataViewsProvider<readonly SchemaFieldDefinition[]>;
      /**
       * The parts on the page, in order. `part` names one: "ActionBar",
       * "Filters", "Pagination", "QueryBar", "SavedViews", "Search",
       * "SortPanel" or "Table". The other members are what the part takes:
       * `label`, the name of a table or of the search; `id`, `columns` and
       * `selectable` of a table, and `settings`, true where it has its
       * settings menu; `actions`, the names of an action bar's buttons, and
       * `indicator`, its own count; `quickFilters` and `presets` of a query
       * bar; `primary` of the filters.
       */
      readonly parts: readonly Readonly<Record<string, unknown>>[];
      readonly messages: Partial<DataViewsMessages>;
      /** False mounts what the server sends, before any script runs. */
      readonly scripts: boolean;
    }) => ScenarioDriver | Promise<ScenarioDriver>,
  ) => Promise<void>;
};
