import type { PrismFact_fact$key } from "../graphql/index.js";

export interface FactValueProps {
  /** The fact, spread from the engine's `PrismFact_fact` fragment. */
  readonly fact: PrismFact_fact$key;
}
