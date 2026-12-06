import { Link } from "@canonical/router-react";
import type { ReactElement, ReactNode } from "react";

/** A link to a term's page in the Definitions lens. */
export default function TermLink({
  name,
  term,
  current = false,
  children,
}: {
  readonly name: string;
  readonly term: string;
  readonly current?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Link
      aria-current={current ? "page" : undefined}
      params={{ term }}
      to={`${name}:term`}
    >
      {children}
    </Link>
  );
}
