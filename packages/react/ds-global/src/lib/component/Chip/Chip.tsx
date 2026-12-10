import { isValidElement, type ReactElement } from "react";
import "./styles.css";
import Badge from "../Badge/Badge.js";
import type { ChipProps } from "./types.js";

const componentCssClassName = "ds chip";

const graphemes =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : undefined;

const countGraphemes = (text: string): number =>
  graphemes ? [...graphemes.segment(text)].length : [...text].length;

/**
 * A chip is a compact, interactive component used to represent an attribute,
 * entity, or filter while facilitating secondary actions.
 *
 * The root element is variable: a chip with an `onClick` renders a `<button>`
 * (and extends button props), one without renders a `<span>` (and extends span
 * props). Each branch spreads only the native props of its own root — the
 * DS-owned props are destructured out first so none of them leak to the DOM.
 *
 * @implements ds:global.component.chip
 */
const Chip = (props: ChipProps): ReactElement => {
  const hasBadge =
    props.badge !== undefined && props.badge !== null && props.badge !== false;
  // One character and nothing else is drawn as a circle one line across. A
  // character is what the reader sees: a grapheme, combining marks included.
  const text = `${props.lead ?? ""}${props.value ?? ""}`;
  const hasTrailingBadge =
    text.length > 0 &&
    !props.onDismiss &&
    isValidElement(props.badge) &&
    props.badge.type === Badge;
  const isSingle = !hasBadge && !props.onDismiss && countGraphemes(text) === 1;
  const className = [
    componentCssClassName,
    "spacing-control-seat",
    isSingle && "single",
    props.criticality,
    props.release,
    props.className,
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <span className="pill" data-trailing-badge={hasTrailingBadge || undefined}>
      {props.lead && <span className="lead">{props.lead}</span>}
      {props.value && <span className="value">{props.value}</span>}
      {hasBadge && (props.lead || props.value) ? " " : null}
      {hasBadge ? <span className="badge-slot">{props.badge}</span> : null}
      {props.onDismiss && (
        <button
          type="button"
          className="dismiss"
          aria-label="Dismiss"
          onClick={() => props.onDismiss?.()}
        />
      )}
    </span>
  );

  // Interactive chip → <button>. Its native button props (including onClick)
  // are forwarded after the DS-owned props are stripped off.
  if (props.onClick) {
    const {
      criticality: _criticality,
      release: _release,
      lead: _lead,
      value: _value,
      badge: _badge,
      onDismiss: _onDismiss,
      className: _className,
      ...rest
    } = props;
    return (
      // Default type="button" so a Chip inside a <form> doesn't submit it on
      // click (the native default is "submit"); placed before the spread so a
      // caller can still override it via the native `type` prop.
      <button type="button" className={className} {...rest}>
        {content}
      </button>
    );
  }

  // Static chip → <span>.
  const {
    criticality: _criticality,
    release: _release,
    lead: _lead,
    value: _value,
    badge: _badge,
    onDismiss: _onDismiss,
    onClick: _onClick,
    className: _className,
    ...rest
  } = props;
  return (
    <span className={className} {...rest}>
      {content}
    </span>
  );
};

export default Chip;
