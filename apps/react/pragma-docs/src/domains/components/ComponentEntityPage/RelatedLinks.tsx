import { Link } from "@canonical/router-react";
import type React from "react";
import type { RelatedNode } from "./relatedNodes.js";

/**
 * A list of links to other entity pages: parts, family members and the
 * parent a part or specialization points back to. The `params` round-trip
 * matches the catalog's, so every link lands on the same address.
 */
const RelatedLinks = ({
  nodes,
}: {
  readonly nodes: readonly RelatedNode[];
}): React.ReactElement => (
  <ul className="reference-links">
    {nodes.map((node) => (
      <li key={node.uri}>
        <Link params={{ uri: node._meta.curie }} to="componentEntity">
          {node.name ?? node._meta.curie}
        </Link>
      </li>
    ))}
  </ul>
);

export default RelatedLinks;
