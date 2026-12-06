import type { ReactElement } from "react";
import { useFragment } from "react-relay";
import { prismRowFragment } from "../graphql/index.js";
import { useProjection, withLabel } from "../projection/index.js";
import RowView from "./RowView.js";
import type { RowProps } from "./types.js";

/**
 * A thing as a row of a list, for any kind of thing: it reads the thing's
 * slots and draws the site's row for the thing's nearest class, or the plain
 * `RowView`.
 */
export default function Row({
  node,
  linked = true,
  ...props
}: RowProps): ReactElement {
  const data = useFragment(prismRowFragment, node);
  const { uri, Override, home } = useProjection(data, "row");
  const View = Override ?? RowView;

  return (
    <View
      {...props}
      home={linked ? home : undefined}
      slots={withLabel(data._meta.slots, data._meta.curie, uri)}
      uri={uri}
    />
  );
}
