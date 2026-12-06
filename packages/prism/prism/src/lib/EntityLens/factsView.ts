import { type PrismFactsQuery, prismFactsQuery } from "../graphql/index.js";
import { warmQuery } from "../warmQuery/index.js";
import { EntityFacts } from "./common/index.js";
import { FACT_LIMIT } from "./constants.js";
import type { EntityView } from "./types.js";

/** A view of the facts of a thing: its properties worth showing, by name. */
const factsView = {
  label: "Facts",
  content: EntityFacts,
  warm: (uri, { environment, signal }) =>
    warmQuery<PrismFactsQuery>(
      environment,
      prismFactsQuery,
      { uri, first: FACT_LIMIT },
      { signal },
    ),
} as const satisfies EntityView;

export default factsView;
