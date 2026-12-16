import { type ReactElement, useId } from "react";
import { TermTarget } from "../../../TermTarget/index.js";
import type { Neighbour, NeighbourhoodProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-neighbourhood";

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
  className,
  ...props
}: NeighbourhoodProps): ReactElement {
  const headingId = useId();
  const objects = ontologies
    .flatMap((ontology) => ontology.properties)
    .filter(({ kind }) => kind === "OBJECT");
  const groups: readonly (readonly [string, readonly Neighbour[]])[] = [
    ["Broader", term.superclass ? [{ uri: term.superclass.uri }] : []],
    ["Narrower", term.subclasses.map(({ uri }) => ({ uri }))],
    [
      "Points to",
      objects
        .filter(({ domain }) => domain?.uri === term.uri)
        .map(({ range, label, uri }) => ({
          uri: range,
          via: { uri, label: label ?? uri },
        })),
    ],
    [
      "Pointed to by",
      objects.flatMap(({ range, domain, label, uri }) =>
        range === term.uri && domain
          ? [{ uri: domain.uri, via: { uri, label: label ?? uri } }]
          : [],
      ),
    ],
  ];

  return (
    <section
      aria-labelledby={headingId}
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <h2 id={headingId}>Neighbourhood</h2>
      <dl>
        {groups.map(([heading, neighbours]) => (
          <div key={heading}>
            <dt>{heading}</dt>
            {neighbours.length > 0 ? (
              neighbours.map(({ uri, via }) => (
                // A class is reached once directly, and once per property.
                <dd key={`${uri} ${via?.uri ?? ""}`}>
                  <TermTarget name={name} termKeys={termKeys} uri={uri} />
                  {via ? ` through ${via.label}` : null}
                </dd>
              ))
            ) : (
              <dd>None</dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
