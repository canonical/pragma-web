/** What running a case takes: the provider it stands on, and the world. */

import type { DataViewsProvider } from "../../../src/lib/provider/index.js";
import type { SchemaFieldDefinition } from "../../../src/lib/schema/index.js";
import type { Source } from "../../../src/lib/source/index.js";
import type { ViewStore } from "../../../src/lib/views/index.js";
import type { Machine } from "../../examples/machines/types.js";
import type { StageReading, WorldStep } from "../cases/index.js";
import type { ScenarioDriver } from "../types.js";

/** One control as a driver lists it, with its states. */
export type ListedControl = ReturnType<ScenarioDriver["list"]>[number];

/** A case's saved views, and the way another tab changes one. */
export type CaseViewStore = {
  readonly store: ViewStore;
  /** Give a view another query, as another tab would. */
  readonly change: (id: string, query: string) => void;
  /** Let the views be read, where they could not be. */
  readonly allow: () => void;
};

/** The provider a case runs over, and the world around it. */
export type ScenarioStage = {
  readonly provider: DataViewsProvider<readonly SchemaFieldDefinition[]>;
  /** Count requests and moves of the address from here. */
  readonly begin: () => void;
  readonly perform: (step: WorldStep) => Promise<void>;
  readonly read: () => StageReading;
  /** Wait for each request the example API still has to answer. */
  readonly answerAll: () => Promise<void>;
};

/** The example API as a source, and the way to wait for it. */
export type ExampleEndpoint = {
  readonly source: Source<Machine>;
  /** Wait for every answer under way. */
  readonly answerAll: () => Promise<void>;
};

/** What a stand-in page shows, and what was done to it. */
export type StandInPage = {
  readonly driver: ScenarioDriver;
  /** Each call that acts on the page, in order, with what it was given. */
  readonly calls: readonly (readonly unknown[])[];
};

/** What a stand-in page shows; nothing where left out. */
export type StandInPageConfig = {
  readonly controls?: readonly ListedControl[];
  readonly focus?: ReturnType<ScenarioDriver["readFocus"]>;
  readonly text?: string;
  readonly announcements?: readonly string[];
};
