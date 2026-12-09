import { Markdown } from "@canonical/markdown-react";
import { type ReactElement, useState } from "react";
import { graphql, useFragment } from "react-relay";
import type { EntityHeader_component$key } from "#relay/__generated__/EntityHeader_component.graphql.js";
import entityHeaderFragmentNode from "#relay/__generated__/EntityHeader_component.graphql.js";
import RelatedLinks from "../ComponentEntityPage/RelatedLinks.js";
import EntityTitle from "./EntityTitle.js";
import type { EntityHeaderProps } from "./types.js";
import "./styles.css";

/**
 * Codegen source of truth for `EntityHeader_component` — relay-compiler
 * reads this tag to (re)generate the artifact imported above. The hook uses
 * the GENERATED node because this module sits on the server bricks' native
 * import chain (routes → ComponentEntityPage → here), where no Vite
 * transform rewrites tags and an evaluated tag throws at module scope. The
 * wrapper arrow is never invoked; deleting it would make the next
 * `bun run relay` prune the artifact.
 */
const entityHeaderFragmentSource = (): unknown => graphql`
  fragment EntityHeader_component on Component {
    uri
    _meta {
      curie
    }
    name
    summary
    version
    documentationStages(first: 1) {
      edges { node { _meta { title } } }
    }
    tier {
      uri
      name
      _meta {
        curie
      }
    }
  }
`;
void entityHeaderFragmentSource;

const componentCssClassName = "ds entity-header";

/**
 * The component entity's identity block: name as the page's h1, the
 * summary and metadata share the reading lane beside the page title.
 * Schema-nullable text falls back `name ?? _meta.curie` (zero null tiers
 * live, but the schema allows them — same posture as `ComponentProbe`).
 *
 * `uri` is the absolute IRI (ruling R-2) and stays the identity Relay keys
 * on; `_meta.curie` is the graph's own compact rendering of it, so no
 * namespace table is reconstructed app-side.
 */
const EntityHeader = ({
  className,
  component,
  specializes = [],
}: EntityHeaderProps): ReactElement => {
  const data = useFragment<EntityHeader_component$key>(
    entityHeaderFragmentNode,
    component,
  );
  const [copyStatus, setCopyStatus] = useState("");
  const stage = data.documentationStages.edges.at(0)?.node._meta.title;

  return (
    <header
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <EntityTitle title={data.name ?? data._meta.curie} />
      <div className="reference-introduction">
        <div className="reference-reading entity-header-summary">
          {data.summary ? (
            <Markdown source={data.summary} idPrefix="summary-" />
          ) : (
            <p>No summary recorded.</p>
          )}
        </div>
        <dl className="reference-metadata">
          <div>
            <dt className="p">Tier</dt>
            <dd className="p">
              {data.tier
                ? (data.tier.name ?? data.tier._meta.curie)
                : "Untiered"}
            </dd>
          </div>
          {specializes.length > 0 && (
            <div>
              <dt className="p">Specializes</dt>
              <dd className="p">
                <RelatedLinks nodes={specializes} />
              </dd>
            </div>
          )}
          {stage && (
            <div>
              <dt className="p">Stage</dt>
              <dd className="p">{stage}</dd>
            </div>
          )}
          {data.version && (
            <div>
              <dt className="p">Version</dt>
              <dd className="p">{data.version}</dd>
            </div>
          )}
          <div>
            <dt className="p">Identifier</dt>
            <dd className="p">
              <code>{data._meta.curie}</code>{" "}
              <button
                type="button"
                className="reference-copy"
                onClick={() => {
                  if (!navigator.clipboard) {
                    setCopyStatus("Copy is unavailable in this browser.");
                    return;
                  }
                  navigator.clipboard.writeText(data._meta.curie).then(
                    () => setCopyStatus("Copied"),
                    () =>
                      setCopyStatus(
                        "Could not copy. Select and copy the identifier.",
                      ),
                  );
                }}
              >
                Copy
              </button>
              <span role="status">{copyStatus}</span>
            </dd>
          </div>
        </dl>
      </div>
    </header>
  );
};

export default EntityHeader;
