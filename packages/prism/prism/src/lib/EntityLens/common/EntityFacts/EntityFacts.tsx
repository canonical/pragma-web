import type { ReactElement } from "react";
import { Answer } from "../../../Answer/index.js";
import { FactValue } from "../../../Fact/index.js";
import {
  type PrismFactsQuery,
  prismFactsQuery,
} from "../../../graphql/index.js";
import { FACT_LIMIT } from "../../constants.js";
import type { EntityFactsProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity-facts";

/** The facts view: the properties of a thing worth showing, by name. */
export default function EntityFacts({
  uri,
  className,
  ...props
}: EntityFactsProps): ReactElement {
  return (
    <div
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <Answer<PrismFactsQuery>
        query={prismFactsQuery}
        variables={{ uri, first: FACT_LIMIT }}
      >
        {({ node }) => {
          const facts = node?._meta.slots.facts ?? [];

          return facts.length > 0 ? (
            <dl className="list">
              {facts.map((fact, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: two facts may share a name; the place keeps keys unique
                <div key={`${index}:${fact.name}`}>
                  <dt>{fact.name}</dt>
                  <dd>
                    <FactValue fact={fact} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>The graph records no facts about this thing.</p>
          );
        }}
      </Answer>
    </div>
  );
}
