import type { Scenario } from "@canonical/dataviews-core/testing";

/** The page a scenario asks for. */
export type ScenarioSetup = Parameters<Parameters<Scenario["run"]>[0]>[0];
