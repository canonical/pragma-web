import type { ReactNode } from "react";
import { useFragment } from "react-relay";
import { Chip } from "../Chip/index.js";
import { prismFactFragment } from "../graphql/index.js";
import type { FactValueProps } from "./types.js";

/**
 * The value of one of a thing's facts: the thing it names, as a chip, or its
 * text.
 */
export default function FactValue({ fact }: FactValueProps): ReactNode {
  const { value, node } = useFragment(prismFactFragment, fact);

  return node ? <Chip node={node} /> : value;
}
