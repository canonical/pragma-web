import type { ReactElement } from "react";
import { Answer } from "../../../Answer/index.js";
import {
  type PrismArticleQuery,
  prismArticleQuery,
} from "../../../graphql/index.js";
import { Prose } from "../../../Prose/index.js";
import type { EntityArticleProps } from "./types.js";

const componentCssClassName = "prism-entity-article";

/**
 * The article view: a thing's long text, its definition, drawn by the site's
 * text component, when it says more than the description the header shows.
 */
export default function EntityArticle({
  uri,
  className,
  ...props
}: EntityArticleProps): ReactElement {
  return (
    <div
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <Answer<PrismArticleQuery> query={prismArticleQuery} variables={{ uri }}>
        {({ node }) => {
          const text = node?._meta.definition?.trim();

          // The header above already shows the description; a definition
          // that only repeats it adds nothing.
          return text && text !== node?._meta.slots.description?.trim() ? (
            <Prose>{text}</Prose>
          ) : (
            <p>
              The graph records no text for this thing beyond its description.
            </p>
          );
        }}
      </Answer>
    </div>
  );
}
