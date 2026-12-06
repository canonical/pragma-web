import { Chip as DsChip } from "@canonical/react-ds-global";
import type { ReactElement } from "react";
import { ThingLink } from "../projection/index.js";
import type { ChipViewProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-chip";

/**
 * The plain chip: the thing's own label, in the design system's chip, inline
 * in a sentence or alone. It links to the thing's page when it has one. An
 * override for a class may render it with its own parts around it.
 */
export default function ChipView({
  uri,
  slots,
  home,
  className,
  ...props
}: ChipViewProps): ReactElement {
  const chip = <DsChip value={slots.label} />;

  return (
    <span
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      dir="auto"
      {...props}
    >
      {home === undefined ? (
        chip
      ) : (
        <ThingLink
          className={`${componentCssClassName}-link`}
          home={home}
          uri={uri}
        >
          {chip}
        </ThingLink>
      )}
    </span>
  );
}
