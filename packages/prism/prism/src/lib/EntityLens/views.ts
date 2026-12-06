import { warmQuery } from "../warmQuery/index.js";
import {
  type PrismArticleQuery,
  type PrismFactsQuery,
  prismArticleQuery,
  prismFactsQuery,
} from "../graphql/index.js";
import { FACT_LIMIT } from "./constants.js";
import EntityArticle from "./EntityArticle.js";
import EntityFacts from "./EntityFacts.js";
import type { EntityView } from "./types.js";

/** A view of the facts of a thing: its properties worth showing, by name. */
export const factsView = {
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

/**
 * A view of a thing's long text, its definition, drawn as an article by the
 * site's text component.
 */
export const articleView = {
  label: "Article",
  content: EntityArticle,
  warm: (uri, { environment, signal }) =>
    warmQuery<PrismArticleQuery>(
      environment,
      prismArticleQuery,
      { uri },
      { signal },
    ),
} as const satisfies EntityView;
