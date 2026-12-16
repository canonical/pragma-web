import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { useRouter } from "@canonical/router-react";
import { type ReactElement, useId } from "react";
import { useRelayEnvironment } from "react-relay";
import { createOperationDescriptor, getRequest } from "relay-runtime";
import { Answer } from "../../../Answer/index.js";
import { LinkByName } from "../../../byName/index.js";
import {
  type PrismEntityListQuery,
  prismEntityListQuery,
} from "../../../graphql/index.js";
import { assertOneHome, readHomes } from "../../../projection/index.js";
import readPageVariables from "../../readPageVariables.js";
import type { EntityRow } from "../../types.js";
import { EntityCollection, EntityPager } from "./common/index.js";
import type { EntityListProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity-list";

/**
 * The list route of an entity lens: one page of the things of its class, how
 * many of the class's things the page holds, and links to the pages before
 * and after.
 */
export default function EntityList({
  name,
  label,
  classId,
  search,
  className,
  ...props
}: EntityListProps): ReactElement {
  const headingId = useId();
  const environment = useRelayEnvironment();
  const router = useRouter<RouteMap, AnyRoute | undefined>();
  const variables = readPageVariables(classId, search);
  // Two lenses may name one class, one by its IRI and one by its compact
  // name; only the graph's answer holds both names. Checked here, outside
  // the answer's boundary, so the site's mistake is thrown, not drawn as an
  // unanswered graph.
  const stored = environment.lookup(
    createOperationDescriptor(getRequest(prismEntityListQuery), variables)
      .fragment,
  ).data as PrismEntityListQuery["response"] | undefined;

  if (stored?.ontologyClass) {
    assertOneHome(
      readHomes(router.routes),
      stored.ontologyClass.uri,
      stored.ontologyClass._meta.curie,
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <h1 className="heading" id={headingId}>
        {label}
      </h1>
      <Answer<PrismEntityListQuery>
        query={prismEntityListQuery}
        variables={variables}
      >
        {({ ontologyClass }) => {
          if (!ontologyClass) {
            return (
              <p className="empty">
                The graph has no class <code>{classId}</code>, so there is
                nothing to list.
              </p>
            );
          }

          const { instanceCount, instances } = ontologyClass;
          const { pageInfo } = instances;
          const rows = instances.edges.map(
            ({ node }): EntityRow => ({
              uri: node.uri,
              label: node._meta.slots.label.trim() || node._meta.curie,
              category: node._meta.slots.category,
              status: node._meta.slots.status?.value ?? "",
              node,
            }),
          );

          if (instanceCount === 0) {
            return (
              <p className="empty">The graph has nothing of this kind yet.</p>
            );
          }

          return (
            <>
              <p className="count">
                {instanceCount === 1
                  ? "The class has one thing."
                  : `This page lists ${rows.length} of the ${instanceCount} things of this class.`}
              </p>
              {rows.length > 0 ? (
                <EntityCollection label={label} rows={rows} />
              ) : (
                // An old link may point past the last page.
                <p className="empty">
                  Nothing is on this page.{" "}
                  <LinkByName params={{}} to={name}>
                    Go to the first page
                  </LinkByName>
                  .
                </p>
              )}
              {pageInfo.hasPreviousPage || pageInfo.hasNextPage ? (
                <EntityPager
                  label={label}
                  name={name}
                  next={pageInfo.hasNextPage ? pageInfo.endCursor : null}
                  previous={
                    pageInfo.hasPreviousPage ? pageInfo.startCursor : null
                  }
                />
              ) : null}
            </>
          );
        }}
      </Answer>
    </section>
  );
}
