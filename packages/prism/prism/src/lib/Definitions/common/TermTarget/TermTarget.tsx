import type { ReactElement } from "react";
import { TermLink } from "../TermLink/index.js";
import type { TermTargetProps } from "./types.js";

/**
 * What a property points to or applies to: a link to the class's page when
 * the graph has loaded it as a class, its IRI otherwise, such as a datatype.
 */
export default function TermTarget({
  name,
  uri,
  termKeys,
  ...props
}: TermTargetProps): ReactElement {
  const key = termKeys.get(uri);

  return (
    <span {...props}>
      {key ? (
        <TermLink name={name} term={key}>
          {key}
        </TermLink>
      ) : (
        <code>{uri}</code>
      )}
    </span>
  );
}
