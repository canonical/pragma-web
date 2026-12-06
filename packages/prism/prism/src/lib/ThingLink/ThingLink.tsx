import type { ReactElement } from "react";
import { LinkByName } from "../byName/index.js";
import type { ThingLinkProps } from "./types.js";

/**
 * A link to a thing's page: its home route, read from the route table, with
 * its IRI as `uri`.
 */
export default function ThingLink({
  home,
  uri,
  ...props
}: ThingLinkProps): ReactElement {
  return <LinkByName {...props} params={{ uri }} to={home} />;
}
