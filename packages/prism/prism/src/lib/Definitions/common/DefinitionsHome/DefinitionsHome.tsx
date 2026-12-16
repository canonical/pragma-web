import type { ReactElement } from "react";
import { LinkByName } from "../../../byName/index.js";
import type { DefinitionsHomeProps } from "./types.js";

const componentCssClassName = "prism-definitions-home";

/** The lens's list page, beside the tree: what it holds and where to go. */
export default function DefinitionsHome({
  name,
  label,
  className,
  ...props
}: DefinitionsHomeProps): ReactElement {
  return (
    <section
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <h1>{label}</h1>
      <p>
        The classes and properties of every ontology the graph has loaded.
        Choose a term to read its definition and see what it is connected to, or
        see every class at once in the{" "}
        <LinkByName params={{}} to={`${name}:overview`}>
          overview
        </LinkByName>
        .
      </p>
    </section>
  );
}
