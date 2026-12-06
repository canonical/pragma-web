import type { ReactElement } from "react";
import { Prose } from "../Prose/index.js";
import type { PrismTermQuery$data } from "../graphql/index.js";
import TermLink from "./TermLink.js";

const componentCssClassName = "prism-term";

type TermClass = NonNullable<PrismTermQuery$data["ontologyClass"]>;
type TermProperty = NonNullable<PrismTermQuery$data["ontologyProperty"]>;

/** A term's target, as a link when the graph names it as a class. */
function Target({
  name,
  uri,
  termKeys,
}: {
  readonly name: string;
  readonly uri: string;
  readonly termKeys: ReadonlyMap<string, string>;
}): ReactElement {
  const key = termKeys.get(uri);

  return key ? (
    <TermLink name={name} term={key}>
      {key}
    </TermLink>
  ) : (
    <code>{uri}</code>
  );
}

/** What the graph says about a class: its text, its facts and its properties. */
export function ClassInspector({
  name,
  term,
  termKeys,
}: {
  readonly name: string;
  readonly term: TermClass;
  readonly termKeys: ReadonlyMap<string, string>;
}): ReactElement {
  const text = [term._meta.comment, term._meta.definition]
    .filter((part): part is string => Boolean(part?.trim()))
    .join("\n\n");

  return (
    <article className={componentCssClassName}>
      <header>
        <h1>{term._meta.title}</h1>
        <p className={`${componentCssClassName}-kind`}>
          Class <code>{term._meta.curie}</code>
        </p>
      </header>
      {text ? <Prose>{text}</Prose> : <p>The graph records no definition.</p>}
      <dl className={`${componentCssClassName}-facts`}>
        <div>
          <dt>Abstract</dt>
          <dd>{term.isAbstract ? "Yes" : "No"}</dd>
        </div>
        <div>
          <dt>Instances</dt>
          <dd>{term.instanceCount}</dd>
        </div>
      </dl>
      <section aria-labelledby={`${componentCssClassName}-properties`}>
        <h2 id={`${componentCssClassName}-properties`}>Properties</h2>
        {term.properties.length > 0 ? (
          <table className={`${componentCssClassName}-properties`}>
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
                    <Target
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

/** What the graph says about a property: its text, domain, range and kind. */
export function PropertyInspector({
  name,
  term,
  termKeys,
}: {
  readonly name: string;
  readonly term: TermProperty;
  readonly termKeys: ReadonlyMap<string, string>;
}): ReactElement {
  return (
    <article className={componentCssClassName}>
      <header>
        <h1>{term.label ?? term.uri}</h1>
        <p className={`${componentCssClassName}-kind`}>
          Property <code>{term.uri}</code>
        </p>
      </header>
      {term.definition?.trim() ? (
        <Prose>{term.definition}</Prose>
      ) : (
        <p>The graph records no definition.</p>
      )}
      <dl className={`${componentCssClassName}-facts`}>
        <div>
          <dt>Kind</dt>
          <dd>{term.kind.toLocaleLowerCase()}</dd>
        </div>
        <div>
          <dt>Domain</dt>
          <dd>
            {term.domain ? (
              <Target name={name} termKeys={termKeys} uri={term.domain.uri} />
            ) : (
              "Any"
            )}
          </dd>
        </div>
        <div>
          <dt>Range</dt>
          <dd>
            <Target name={name} termKeys={termKeys} uri={term.range} />
          </dd>
        </div>
        <div>
          <dt>One value</dt>
          <dd>{term.functional ? "Yes" : "No"}</dd>
        </div>
        {term.inverse ? (
          <div>
            <dt>Inverse</dt>
            <dd>
              <TermLink name={name} term={term.inverse.uri}>
                {term.inverse.label ?? term.inverse.uri}
              </TermLink>
            </dd>
          </div>
        ) : null}
      </dl>
    </article>
  );
}
