import type { ReactElement } from "react";
import { useFragment } from "react-relay";
import { prismChipFragment } from "../graphql/index.js";
import { useProjection, withLabel } from "../projection/index.js";
import ChipView from "./ChipView.js";
import type { ChipProps } from "./types.js";

/**
 * A thing as a chip, for any kind of thing: it reads the thing's slots and
 * draws the site's chip for the thing's nearest class, or the plain
 * `ChipView`.
 */
export default function Chip({
  node,
  linked = true,
  ...props
}: ChipProps): ReactElement {
  const data = useFragment(prismChipFragment, node);
  const { uri, Override, home } = useProjection(data, "chip");
  const View = Override ?? ChipView;

  return (
    <View
      {...props}
      home={linked ? home : undefined}
      slots={withLabel(data._meta.slots, data._meta.curie, uri)}
      uri={uri}
    />
  );
}
