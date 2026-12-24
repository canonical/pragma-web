import type { TextFilterOperator } from "@canonical/dataviews-core";
import { Button } from "@canonical/react-ds-global";
import { type ReactElement, useId } from "react";
import type { TextFilterProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/TextFilter/styles.css";

const componentCssClassName = "ds data-views-filters-text";

/**
 * One text filter: the text a field must match, a select of how it matches,
 * a Clear, and why what is typed does not apply.
 *
 * @implements ds:apps.subcomponent.data_views_filters-text_filter
 */
export default function TextFilter({
  control,
  filters,
  className,
  ...rest
}: TextFilterProps): ReactElement {
  const inputId = useId();
  const feedbackId = `${inputId}-feedback`;
  const { id, match, message, clear } = control;
  return (
    <div
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <label htmlFor={inputId} className="label">
        {control.label}
      </label>
      {match === null ? null : (
        <select
          className="operator"
          data-control={match.id}
          aria-label={match.label}
          value={match.current}
          onChange={(event) =>
            filters.match(match.id, event.target.value as TextFilterOperator)
          }
        >
          {match.options.map(({ operator, label, disabled }) => (
            <option key={operator} value={operator} disabled={disabled}>
              {label}
            </option>
          ))}
        </select>
      )}
      <input
        id={inputId}
        data-control={id}
        className="input"
        type="text"
        name={control.name ?? undefined}
        value={control.value}
        readOnly={control.readOnly}
        aria-invalid={control.invalid}
        aria-describedby={message === null ? undefined : feedbackId}
        onChange={(event) => filters.type(id, event.target.value)}
      />
      {clear === null ? null : (
        <Button
          type="button"
          importance="tertiary"
          className="clear"
          data-control={clear.id}
          onClick={() => filters.choose(clear.id)}
        >
          {clear.label}
        </Button>
      )}
      {/* Mounted even when empty, so a message appearing is announced. */}
      <p id={feedbackId} className="feedback" role="status">
        {message}
      </p>
    </div>
  );
}
