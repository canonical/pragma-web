import { Link } from "@canonical/router-react";
import type { ReactElement } from "react";
import type { ThingLinkProps } from "./types.js";

/**
 * A link to a thing's page: its home route, with its IRI as `uri`. A home
 * route's name is read from the route table at run time, so the router's
 * types cannot check it or its params.
 */
export default function ThingLink({
  home,
  uri,
  ...props
}: ThingLinkProps): ReactElement {
  return <Link {...props} params={{ uri } as never} to={home as never} />;
}
