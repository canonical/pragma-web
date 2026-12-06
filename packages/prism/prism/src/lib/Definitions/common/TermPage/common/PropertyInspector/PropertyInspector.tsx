import type { ReactElement } from "react";
import { Prose } from "../../../../../Prose/index.js";
import { TermLink } from "../../../TermLink/index.js";
import { TermTarget } from "../../../TermTarget/index.js";
import type { PropertyInspectorProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-property-inspector";

/** What the graph says about a property: its text, kind, domain and range. */
export default function PropertyInspector({
  name,
  term,
  termKeys,
  className,
  ...props
}: PropertyInspectorProps): ReactElement {
  return (
    <article
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <header>
        <h1>{term.label ?? term.uri}</h1>
        <p className="kind">
          Property <code>{term.uri}</code>
        </p>
      </header>
      {term.definition?.trim() ? (
        <Prose>{term.definition}</Prose>
      ) : (
        <p>The graph records no definition.</p>
      )}
      <dl className="facts">
        <div>
          <dt>Kind</dt>
          <dd>{term.kind.toLocaleLowerCase()}</dd>
        </div>
        <div>
          <dt>Domain</dt>
          <dd>
            {term.domain ? (
              <TermTarget
                name={name}
                termKeys={termKeys}
                uri={term.domain.uri}
              />
            ) : (
              "Any"
            )}
          </dd>
        </div>
        <div>
          <dt>Range</dt>
          <dd>
            <TermTarget name={name} termKeys={termKeys} uri={term.range} />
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
