import type { ReactElement } from "react";
import type { PrismTermQuery$data } from "../graphql/index.js";
import TermLink from "./TermLink.js";
import type { Ontologies } from "./types.js";

const componentCssClassName = "prism-neighbourhood";

type TermClass = NonNullable<PrismTermQuery$data["ontologyClass"]>;

interface Neighbour {
  readonly uri: string;
  readonly via?: string;
}

/**
 * The classes a class is connected to, one step away: the class it
 * specialises, the classes that specialise it, the classes its properties
 * point to, and the classes whose properties point to it.
 */
export default function Neighbourhood({
  name,
  term,
  ontologies,
  termKeys,
}: {
  readonly name: string;
  readonly term: TermClass;
  readonly ontologies: Ontologies;
  readonly termKeys: ReadonlyMap<string, string>;
}): ReactElement {
  const properties = ontologies.flatMap((ontology) => ontology.properties);
  const objects = properties.filter(({ kind }) => kind === "OBJECT");
  const groups: readonly (readonly [string, readonly Neighbour[]])[] = [
    ["Broader", term.superclass ? [{ uri: term.superclass.uri }] : []],
    ["Narrower", term.subclasses.map(({ uri }) => ({ uri }))],
    [
      "Points to",
      objects
        .filter(({ domain }) => domain?.uri === term.uri)
        .map(({ range, label, uri }) => ({ uri: range, via: label ?? uri })),
    ],
    [
      "Pointed to by",
      objects.flatMap(({ range, domain, label, uri }) =>
        range === term.uri && domain
          ? [{ uri: domain.uri, via: label ?? uri }]
          : [],
      ),
    ],
  ];

  return (
    <section
      aria-labelledby={`${componentCssClassName}-heading`}
      className={componentCssClassName}
    >
      <h2 id={`${componentCssClassName}-heading`}>Neighbourhood</h2>
      <dl>
        {groups.map(([heading, neighbours]) => (
          <div key={heading}>
            <dt>{heading}</dt>
            {neighbours.length > 0 ? (
              neighbours.map(({ uri, via }) => {
                const key = termKeys.get(uri);

                return (
                  <dd key={`${uri} ${via ?? ""}`}>
                    {key ? (
                      <TermLink name={name} term={key}>
                        {key}
                      </TermLink>
                    ) : (
                      <code>{uri}</code>
                    )}
                    {via ? ` through ${via}` : null}
                  </dd>
                );
              })
            ) : (
              <dd>None</dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
