/**
 * One set of scenarios for every binding: what a scenario is, and the driver
 * a binding writes so that one can reach its page.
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
 * How a scenario reaches a page. Each binding writes one. A scenario names a
 * control by role and name only, never an element or a selector, so a driver
 * may search every shadow root and find the focus inside one.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ScenarioDriver = {
  /** The controls present with a role, and their states. */
  readonly list: (
    role: string,
  ) => readonly (ScenarioControl & Readonly<Record<string, unknown>>)[];
  readonly readFocus: () => ScenarioControl | null;
  readonly readText: () => string;
  /** Everything announced, in order. */
  readonly readAnnouncements: () => readonly string[];
  readonly type: (on: ScenarioControl, text: string) => void;
  readonly press: (on: ScenarioControl) => void;
  readonly pressKey: (
    on: ScenarioControl | null,
    key: Pick<KeyPress, "key"> & Partial<KeyPress>,
  ) => void;
  readonly focus: (on: ScenarioControl) => void;
  readonly leave: () => void;
  readonly resize: (width: number) => void;
  /** Scripts start, over a page mounted with `scripts: false`. */
  readonly hydrate: () => void;
  readonly settle: () => Promise<void>;
  readonly dispose: () => void;
};

/**
 * One scenario: a row of the reference cases that can be run.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Scenario = {
  /** The row's id, such as "BAR.EDIT.4". */
  readonly id: string;
  readonly title: string;
  readonly part: string;
  /** Run it over a page the binding mounts; reject with what did not hold. */
  readonly run: (
    mount: (setup: {
      readonly provider: DataViewsProvider<readonly SchemaFieldDefinition[]>;
      readonly parts: readonly Readonly<Record<string, unknown>>[];
      readonly messages: Partial<DataViewsMessages>;
      /** False mounts what the server sends, before any script runs. */
      readonly scripts: boolean;
    }) => ScenarioDriver | Promise<ScenarioDriver>,
  ) => Promise<void>;
};
