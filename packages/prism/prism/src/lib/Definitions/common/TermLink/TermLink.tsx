import type { ReactElement } from "react";
import { LinkByName } from "../../../byName/index.js";
import type { TermLinkProps } from "./types.js";

/** A link to a term's page in the Definitions lens. */
export default function TermLink({
  name,
  term,
  current = false,
  children,
  ...props
}: TermLinkProps): ReactElement {
  return (
    <LinkByName
      {...props}
      aria-current={current ? "page" : undefined}
      params={{ term }}
      to={`${name}:term`}
    >
      {children}
    </LinkByName>
  );
}
