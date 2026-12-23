/** What the page driver works with: a page, and the controls found on it. */

import type { ScenarioDriver } from "../types.js";

/** A control as a scenario names one. */
export type NamedControl = Parameters<ScenarioDriver["press"]>[0];

/** A control as the driver lists it, with its states. */
export type ListedControl = ReturnType<ScenarioDriver["list"]>[number];

/** A key as a scenario presses it. */
export type PressedKey = Parameters<ScenarioDriver["pressKey"]>[1];

/**
 * Do something to the page, and draw what that changed before returning: the
 * next key goes to whatever then has the focus, as it does in a browser. A
 * framework that draws later has to be made to draw here.
 */
export type Flush = (work: () => unknown) => void;

/** What types into a page's text fields. */
export type FieldEditor = {
  /** Give a field other text. */
  readonly edit: (field: HTMLInputElement, value: string) => void;
  /** The reader is done with a field: report what was typed as a change. */
  readonly commit: (field: HTMLInputElement) => void;
};

/** One element with a role, and what assistive technology calls it. */
export type FoundElement = {
  readonly element: HTMLElement;
  readonly name: string;
  readonly description: string;
};

/**
 * The page a driver reaches: where its parts are, and how it goes. Each
 * binding says it of its own.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DrivenPage = {
  /** Holds every part, and nothing else. */
  readonly container: HTMLElement;
  readonly flush: Flush;
  /** Let every frame and timer the page waits for go by, once. */
  readonly advance: () => Promise<void>;
  /** Start the scripts over the server's page. */
  readonly hydrate: () => void;
  /** Tell whatever measures the page that it is this wide. */
  readonly resize: (width: number) => void;
  readonly dispose: () => void;
};
