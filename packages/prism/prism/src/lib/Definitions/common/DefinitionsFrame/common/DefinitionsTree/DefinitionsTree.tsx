import type { ReactElement } from "react";
import buildClassTree from "../../../../buildClassTree.js";
import type { ClassTree, OntologyClassEntry } from "../../../../types.js";
import { TermLink } from "../../../TermLink/index.js";
import type { DefinitionsTreeProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-definitions-tree";

/**
 * Every ontology the graph has loaded, each with its classes as a tree by
 * superclass and its properties after them, every term a link to its page.
 * A cycle of superclasses is broken at its least IRI, so every class is
 * drawn once.
 */
export default function DefinitionsTree({
  name,
  ontologies,
  term,
  className,
  ...props
}: DefinitionsTreeProps): ReactElement {
  const branch = (
    entries: readonly OntologyClassEntry[],
    tree: ClassTree<OntologyClassEntry>,
  ): ReactElement => (
    <ul>
      {entries.map(({ uri, _meta }) => {
        const below = tree.childrenOf.get(uri);

        return (
          <li key={uri}>
            <TermLink
              current={term === _meta.curie || term === uri}
              name={name}
              term={_meta.curie}
            >
              {_meta.title}
            </TermLink>
            {below ? branch(below, tree) : null}
          </li>
        );
      })}
    </ul>
  );

  return (
    <nav
      aria-label="Terms"
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {ontologies.map(({ prefix, label, classes, properties }) => {
        const tree = buildClassTree(classes);

        return (
          <section aria-label={label ?? prefix} key={prefix}>
            <h2 className="heading">{label ?? prefix}</h2>
            {classes.length > 0 ? branch(tree.roots, tree) : null}
            {properties.length > 0 ? (
              <details>
                <summary>Properties</summary>
                <ul>
                  {properties.map(({ uri, label: propertyLabel }) => (
                    <li key={uri}>
                      <TermLink current={term === uri} name={name} term={uri}>
                        {propertyLabel ?? uri}
                      </TermLink>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>
        );
      })}
    </nav>
  );
}
