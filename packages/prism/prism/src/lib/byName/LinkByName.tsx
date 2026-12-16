import { Link } from "@canonical/router-react";
import type { ReactElement } from "react";
import type { LinkByNameProps } from "./types.js";

/**
 * The router's `Link` to a route the engine names only at run time: a lens's
 * own routes, `name:term` or `name:view`, and a class's home, read from the
 * route table. The router's types check a route name against the table the
 * site registers, which the engine cannot see, so this module and
 * `navigateByName` are the only places the engine sets those types aside.
 */
const LinkByName = Link as unknown as (props: LinkByNameProps) => ReactElement;

export default LinkByName;
