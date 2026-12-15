import { Head } from "@canonical/react-head";
import type React from "react";
import { graphql, useLazyLoadQuery } from "react-relay";
import { QueryBoundary } from "#lib/QueryBoundary";
import type { ComponentEntityQuery } from "#relay/__generated__/ComponentEntityQuery.graphql.js";
import componentEntityQueryNode from "#relay/__generated__/ComponentEntityQuery.graphql.js";
import { EntityHeader } from "../EntityHeader/index.js";
import { RELATION_PAGE_SIZE } from "../entityQuery.js";
import { NeighbourhoodWell } from "../NeighbourhoodWell/index.js";
import { PropertiesSection } from "../PropertiesSection/index.js";
import { RelationsSection } from "../RelationsSection/index.js";
import AnatomySection from "./AnatomySection.js";
import {
  ButtonExample,
  ButtonVariants,
  buttonFamilies,
} from "./ButtonExamples.js";
import ComponentProse from "./ComponentProse.js";
import PartEntity from "./PartEntity.js";
import { anatomyRelations, nodesOf } from "./relatedNodes.js";
import type { ComponentEntityPageProps } from "./types.js";
import "../reference.css";
import "./styles.css";

/**
 * Codegen source of truth for `ComponentEntityQuery` — relay-compiler reads
 * this tag to (re)generate the artifact imported above; the hook consumes
 * the generated node because this module sits on the server bricks' native
 * import chain (routes → here), where an evaluated tag throws at module
 * scope. Never invoked. `name`/`uri`/`_meta.curie` ride at the root
 * selection beside the masked fragment spreads: the page itself needs them
 * for the head title and the not-found line, and fragment data is
 * invisible to it by design. The title's URI fallback is the COMPACT form
 * (`_meta.curie`) — a browser tab is an identity line like any other.
 */
const componentEntityQuerySource = (): unknown => graphql`
  query ComponentEntityQuery($uri: String!, $count: Int!) {
    component(uri: $uri) {
      name
      uri
      _meta {
        curie
      }
      usage
      guidelines
      anatomyDsl
      anatomyClassic
      decisionLog
      subcomponents(first: $count) {
        edges {
          node {
            uri
            name
            _meta { curie }
          }
        }
      }
      specializedBies(first: $count) {
        edges {
          node {
            uri
            name
            _meta { curie }
          }
        }
      }
      inheritsFroms(first: $count) {
        edges {
          node {
            uri
            name
            _meta { curie }
          }
        }
      }
      modifierFamilies(first: $count) {
        edges {
          node {
            uri
            name
            _meta { curie }
            modifiers(first: 100) {
              edges {
                node {
                  uri
                  name
                  _meta { curie }
                }
              }
            }
          }
        }
      }
      ...EntityHeader_component
      ...PropertiesSection_component
      ...RelationsSection_component @arguments(count: $count)
      ...NeighbourhoodWell_component @arguments(count: $count)
    }
    subcomponent(uri: $uri) {
      name
      uri
      _meta {
        curie
      }
      summary
      parentComponents(first: $count) {
        edges {
          node {
            uri
            name
            _meta { curie }
          }
        }
      }
    }
  }
`;
void componentEntityQuerySource;

const componentCssClassName = "ds component-entity";

/**
 * The data-bearing interior: ONE `useLazyLoadQuery` per page (the P-2/P-5
 * register), fragments fan out to the section components. A null
 * `component` renders the in-canvas not-found branch — ruling R4: unknown
 * URIs are a 200 with an honest alert, never an HTTP 404, because the URI
 * space is the graph's, not the router's.
 */
const EntityContent = ({
  uri,
}: {
  readonly uri: string;
}): React.ReactElement => {
  const data = useLazyLoadQuery<ComponentEntityQuery>(
    componentEntityQueryNode,
    {
      uri,
      count: RELATION_PAGE_SIZE,
    },
  );
  const component = data.component;

  if (!component && data.subcomponent) {
    return <PartEntity part={data.subcomponent} />;
  }

  if (!component) {
    return (
      <>
        <Head title="Component not found" />
        <p role="alert">
          No component found at <code>{uri}</code>. The catalog lists every
          component the graph carries.
        </p>
      </>
    );
  }

  const isButton = component._meta.curie === "ds:global.component.button";
  const families = isButton ? buttonFamilies(component) : [];
  const anatomyContent = anatomyRelations(component);
  // The in-page index lives in the side navigation (componentSections in
  // sections.ts lists these sections in this order, by their heading ids).
  return (
    <>
      <Head title={component.name ?? component._meta.curie} />
      <div className="component-reference">
        <article className="component-entity-article">
          <EntityHeader
            component={component}
            specializes={nodesOf(component.inheritsFroms)}
          />
          <div className="reference-body">
            {isButton && <ButtonExample />}
            {families.length > 0 && <ButtonVariants families={families} />}
            {component.usage && (
              <ComponentProse
                source={component.usage}
                heading="Usage"
                scope="usage"
              />
            )}
            {component.guidelines && (
              <ComponentProse
                source={component.guidelines}
                heading="Guidelines"
                scope="guidelines"
                compact
                families={component.modifierFamilies.edges.map(({ node }) => ({
                  name: node.name ?? node._meta.curie,
                  modifiers: node.modifiers.edges.map(
                    ({ node: modifier }) =>
                      modifier.name ?? modifier._meta.curie,
                  ),
                }))}
              />
            )}
            {anatomyContent.shown && (
              <AnatomySection
                anatomy={anatomyContent.anatomy}
                parts={anatomyContent.parts}
                specializedBy={anatomyContent.specializedBy}
              />
            )}
            <PropertiesSection component={component} />
            <RelationsSection component={component} />
            {component.decisionLog && (
              <ComponentProse
                source={component.decisionLog}
                heading="Changes"
                scope="changes"
              />
            )}
          </div>
        </article>
      </div>
      <NeighbourhoodWell component={component} />
    </>
  );
};

/**
 * The component entity route (`/components/:uri`, key `componentEntity`).
 * The `data-view` marker and the boundaries live OUTSIDE the suspending
 * interior so route content never suspends at Outlet level — suspension
 * there would swap the whole Shell for the fallback (the PlaygroundPage
 * precedent). `params.uri` arrives percent-decoded from the router codec.
 */
const ComponentEntityPage = ({
  className,
  params,
}: ComponentEntityPageProps): React.ReactElement => {
  const uri = String(params.uri);

  return (
    <section
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      data-view="component-entity"
    >
      <QueryBoundary
        error={
          <p role="alert">
            The graph query failed. Is the dev backend up? Reload to retry.
          </p>
        }
        loading={<p>Loading the component…</p>}
        query={componentEntityQueryNode}
        variables={{ uri, count: RELATION_PAGE_SIZE }}
      >
        <EntityContent uri={uri} />
      </QueryBoundary>
    </section>
  );
};

export default ComponentEntityPage;
