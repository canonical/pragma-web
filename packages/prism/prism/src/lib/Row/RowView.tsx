import type { ReactElement } from "react";
import { ThingLink } from "../ThingLink/index.js";
import type { RowViewProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-row";

/**
 * The plain row: one line of a list, with the thing's label, linked to its
 * page when it has one, then its category and, when it has one, its status,
 * as text: the label of the thing a status names (its compact name when the
 * label has no text), or its value.
 * The spaces between them are for a screen reader, which reads the row as
 * one phrase; the flex layout draws the gaps.
 */
export default function RowView({
  uri,
  slots,
  home,
  className,
  ...props
}: RowViewProps): ReactElement {
  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      <span className={`${componentCssClassName}-label`} dir="auto">
        {home === undefined ? (
          slots.label
        ) : (
          <ThingLink home={home} uri={uri}>
            {slots.label}
          </ThingLink>
        )}
      </span>{" "}
      <span className={`${componentCssClassName}-category`}>
        {slots.category}
      </span>
      {slots.status ? (
        <>
          {" "}
          <span className={`${componentCssClassName}-status`}>
            {slots.status.node
              ? slots.status.node._meta.slots.label.trim() ||
                slots.status.node._meta.curie
              : slots.status.value}
          </span>
        </>
      ) : null}
    </div>
  );
}
