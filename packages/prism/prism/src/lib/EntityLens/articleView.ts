import { type PrismArticleQuery, prismArticleQuery } from "../graphql/index.js";
import { warmQuery } from "../warmQuery/index.js";
import { EntityArticle } from "./common/index.js";
import type { EntityView } from "./types.js";

/**
 * A view of a thing's long text, its definition, drawn as an article by the
 * site's text component.
 */
const articleView = {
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

export default articleView;
