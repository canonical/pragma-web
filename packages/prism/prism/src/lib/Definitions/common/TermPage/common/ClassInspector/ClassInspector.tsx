import { type ReactElement, useId } from "react";
import { Prose } from "../../../../../Prose/index.js";
import { TermLink } from "../../../TermLink/index.js";
import { TermTarget } from "../../../TermTarget/index.js";
import type { ClassInspectorProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-class-inspector";

/**
 * What the graph says about a class: its text, whether it is abstract, how
 * many things it has, and its properties, each with its kind and range.
 */
export default function ClassInspector({
  name,
  term,
  termKeys,
  className,
  ...props
}: ClassInspectorProps): ReactElement {
  const propertiesId = useId();
  const text = [term._meta.comment, term._meta.definition]
    .filter((part): part is string => Boolean(part?.trim()))
    .join("\n\n");

  return (
    <article
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <header>
        <h1>{term._meta.title}</h1>
        <p className="kind">
          Class <code>{term._meta.curie}</code>
        </p>
      </header>
      {text ? <Prose>{text}</Prose> : <p>The graph records no definition.</p>}
      <dl className="facts">
        <div>
          <dt>Abstract</dt>
          <dd>{term.isAbstract ? "Yes" : "No"}</dd>
        </div>
        <div>
          <dt>Instances</dt>
          <dd>{term.instanceCount}</dd>
        </div>
      </dl>
      <section aria-labelledby={propertiesId}>
        <h2 id={propertiesId}>Properties</h2>
        {term.properties.length > 0 ? (
          <table className="properties">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Kind</th>
                <th scope="col">Range</th>
                <th scope="col">Required</th>
                <th scope="col">One value</th>
              </tr>
            </thead>
            <tbody>
              {term.properties.map((entry) => (
                <tr key={entry.property.uri}>
                  <th scope="row">
                    <TermLink name={name} term={entry.property.uri}>
                      {entry.name}
                    </TermLink>
                    {entry.inherited ? " (inherited)" : null}
                  </th>
                  <td>{entry.property.kind.toLocaleLowerCase()}</td>
                  <td>
                    <TermTarget
                      name={name}
                      termKeys={termKeys}
                      uri={entry.property.range}
                    />
                  </td>
                  <td>{entry.required ? "Yes" : "No"}</td>
                  <td>{entry.singular ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>The class has no properties.</p>
        )}
      </section>
    </article>
  );
}
