import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import type { FetchPolicy } from "relay-runtime";
import { Answer } from "../Answer/index.js";
import { type PrismArticleQuery, prismArticleQuery } from "../graphql/index.js";
import { Prose } from "../Prose/index.js";
import { LOADING, UNAVAILABLE } from "./constants.js";
import type { EntityViewProps } from "./types.js";

const componentCssClassName = "prism-entity-article";

function ArticleText({
  uri,
  fetchPolicy,
}: EntityViewProps & { readonly fetchPolicy: FetchPolicy }): ReactElement {
  const { node } = useLazyLoadQuery<PrismArticleQuery>(
    prismArticleQuery,
    { uri },
    { fetchPolicy },
  );
  const text = node?._meta.definition?.trim();

  // The header above already shows the description; a definition that only
  // repeats it adds nothing.
  return text && text !== node?._meta.slots.description?.trim() ? (
    <Prose className={componentCssClassName}>{text}</Prose>
  ) : (
    <p>The graph records no text for this thing beyond its description.</p>
  );
}

/** The article view: a thing's long text, drawn by the site's text component. */
export default function EntityArticle({ uri }: EntityViewProps): ReactElement {
  return (
    <Answer<PrismArticleQuery>
      loading={<p>{LOADING}</p>}
      query={prismArticleQuery}
      unavailable={<p role="status">{UNAVAILABLE}</p>}
      variables={{ uri }}
    >
      {(fetchPolicy) => <ArticleText fetchPolicy={fetchPolicy} uri={uri} />}
    </Answer>
  );
}
