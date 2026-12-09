import { Markdown } from "@canonical/markdown-react";
import { Head } from "@canonical/react-head";
import type React from "react";
import type { ComponentEntityQuery } from "#relay/__generated__/ComponentEntityQuery.graphql.js";
import EntityTitle from "../EntityHeader/EntityTitle.js";
import RelatedLinks from "./RelatedLinks.js";
import { nodesOf } from "./relatedNodes.js";

type Part = NonNullable<ComponentEntityQuery["response"]["subcomponent"]>;

/**
 * The detail page of a part (a graph `Subcomponent`, such as Card.Header):
 * the same header construction as a component's, with a "Part of" row
 * linking back to the component that owns it (graph `parentComponents`).
 * The catalog hides parts, so this page is reached from the parent's
 * Anatomy section.
 */
const PartEntity = ({ part }: { readonly part: Part }): React.ReactElement => {
  const title = part.name ?? part._meta.curie;
  const parents = nodesOf(part.parentComponents);

  return (
    <>
      <Head title={title} />
      <div className="component-reference">
        <article className="component-entity-article">
          <header className="ds entity-header">
            <EntityTitle title={title} />
            <div className="reference-introduction">
              <div className="reference-reading entity-header-summary">
                {part.summary ? (
                  <Markdown source={part.summary} idPrefix="summary-" />
                ) : (
                  <p>No summary recorded.</p>
                )}
              </div>
              <dl className="reference-metadata">
                {parents.length > 0 && (
                  <div>
                    <dt className="p">Part of</dt>
                    <dd className="p">
                      <RelatedLinks nodes={parents} />
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="p">Identifier</dt>
                  <dd className="p">
                    <code>{part._meta.curie}</code>
                  </dd>
                </div>
              </dl>
            </div>
          </header>
        </article>
      </div>
    </>
  );
};

export default PartEntity;
