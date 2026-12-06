import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import type { FetchPolicy } from "relay-runtime";
import { Answer } from "../Answer/index.js";
import {
  type PrismEntityListQuery,
  prismEntityListQuery,
} from "../graphql/index.js";
import { LOADING, UNAVAILABLE } from "./constants.js";
import EntityPages from "./EntityPages.js";
import type { EntityListProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity-list";

function EntityListAnswer({
  label,
  classId,
  fetchPolicy,
}: {
  readonly label: string;
  readonly classId: string;
  readonly fetchPolicy: FetchPolicy;
}): ReactElement {
  const { ontologyClass } = useLazyLoadQuery<PrismEntityListQuery>(
    prismEntityListQuery,
    { class: classId },
    { fetchPolicy },
  );

  return ontologyClass ? (
    <EntityPages label={label} node={ontologyClass} />
  ) : (
    <p className={`${componentCssClassName}-empty`}>
      The graph has no class <code>{classId}</code>, so there is nothing to
      list.
    </p>
  );
}

/** The list route of an entity lens: the things of its class. */
export default function EntityList({
  label,
  classId,
}: EntityListProps): ReactElement {
  const headingId = `${componentCssClassName}-heading`;

  return (
    <section aria-labelledby={headingId} className={componentCssClassName}>
      <h1 className={`${componentCssClassName}-heading`} id={headingId}>
        {label}
      </h1>
      <Answer<PrismEntityListQuery>
        loading={<p>{LOADING}</p>}
        query={prismEntityListQuery}
        unavailable={<p role="status">{UNAVAILABLE}</p>}
        variables={{ class: classId }}
      >
        {(fetchPolicy) => (
          <EntityListAnswer
            classId={classId}
            fetchPolicy={fetchPolicy}
            label={label}
          />
        )}
      </Answer>
    </section>
  );
}
