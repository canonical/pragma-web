import { Link } from "@canonical/router-react";
import type { ReactElement } from "react";

const componentCssClassName = "prism-definitions-home";

/** The lens's list page, beside the tree: what it holds and where to go. */
export default function DefinitionsHome({
  name,
  label,
}: {
  readonly name: string;
  readonly label: string;
}): ReactElement {
  return (
    <section className={componentCssClassName}>
      <h1>{label}</h1>
      <p>
        The classes and properties of every ontology the graph has loaded.
        Choose a term to read its definition and see what it is connected to,
        or see every class at once in the{" "}
        <Link to={`${name}:overview`}>overview</Link>.
      </p>
    </section>
  );
}
