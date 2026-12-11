import type { ReactElement } from "react";
import { useFragment } from "react-relay";
import { prismCardFragment } from "../graphql/index.js";
import { useProjection, withLabel } from "../projection/index.js";
import CardView from "./CardView.js";
import type { CardProps } from "./types.js";

/**
 * A thing as a card, for any kind of thing: it reads the thing's slots and
 * draws the site's card for the thing's nearest class, or the plain
 * `CardView`.
 */
export default function Card({
  node,
  linked = true,
  ...props
}: CardProps): ReactElement {
  const data = useFragment(prismCardFragment, node);
  const { uri, Override, home } = useProjection(data, "card");
  const View = Override ?? CardView;

  return (
    <View
      {...props}
      home={linked ? home : undefined}
      slots={withLabel(data._meta.slots, data._meta.curie, uri)}
      uri={uri}
    />
  );
}
