import type { ReactElement } from "react";
import { TypedInput } from "../TypedInput/index.js";
import type { TextPanelProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/TextPanel/styles.css";

const componentCssClassName = "ds data-views-quick-filter-text";

/**
 * A text's panel: one input per operator its source offers on the field,
 * each named by the field and the operator, as "name contains", and each
 * committing on Enter or on leaving it.
 */
export default function TextPanel({
  filter,
  filters,
  className,
  ...rest
}: TextPanelProps): ReactElement {
  return (
    <div
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {filter.inputs.map((input) => (
        <TypedInput
          key={input.id}
          kind={filter.kind}
          input={input}
          filters={filters}
        />
      ))}
    </div>
  );
}
