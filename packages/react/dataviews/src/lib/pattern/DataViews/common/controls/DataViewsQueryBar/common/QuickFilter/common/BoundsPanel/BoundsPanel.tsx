import type { ReactElement } from "react";
import { useId } from "react";
import { TypedInput } from "../TypedInput/index.js";
import type { BoundsPanelProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/BoundsPanel/styles.css";

const componentCssClassName = "ds data-views-quick-filter-bounds";

/**
 * A number's or a date's panel: an input for the lower bound and one for
 * the upper, where the source offers each, committing on Enter or on
 * leaving it. A number is typed
 * in any of its display units, which a hint names for both inputs.
 */
export default function BoundsPanel({
  filter,
  filters,
  className,
  ...rest
}: BoundsPanelProps): ReactElement {
  const hintId = useId();
  const { kind, hint, inputs } = filter;
  return (
    <div
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {hint !== null && (
        <p id={hintId} className="hint">
          {hint}
        </p>
      )}
      {inputs.map((input) => (
        <TypedInput
          key={input.id}
          kind={kind}
          input={input}
          hintId={hint === null ? undefined : hintId}
          filters={filters}
        />
      ))}
    </div>
  );
}
