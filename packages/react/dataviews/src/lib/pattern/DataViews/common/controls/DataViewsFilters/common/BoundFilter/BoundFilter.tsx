import { Button } from "@canonical/react-ds-global";
import { type ReactElement, useId } from "react";
import type { BoundFilterProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/BoundFilter/styles.css";

const componentCssClassName = "ds data-views-filters-bound";

/**
 * One bound of a number or date field: a native input carrying the schema's
 * limits, the least or greatest value a record holds as a hint, a Clear, and
 * why what is typed does not apply.
 *
 * @implements ds:apps.subcomponent.data_views_filters-bound_filter
 */
export default function BoundFilter({
  control,
  filters,
  className,
  ...rest
}: BoundFilterProps): ReactElement {
  const inputId = useId();
  const feedbackId = `${inputId}-feedback`;
  const hintId = `${inputId}-hint`;
  const { id, hint, message, clear } = control;
  const describedBy = [
    hint === null ? null : hintId,
    message === null ? null : feedbackId,
  ]
    .filter((describer) => describer !== null)
    .join(" ");
  return (
    <div
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <label htmlFor={inputId} className="label">
        {control.label}
      </label>
      <input
        id={inputId}
        data-control={id}
        className="input"
        type={control.type}
        min={control.min ?? undefined}
        max={control.max ?? undefined}
        step={control.type === "number" ? "any" : undefined}
        name={control.name ?? undefined}
        value={control.value}
        readOnly={control.readOnly}
        aria-invalid={control.invalid}
        aria-describedby={describedBy || undefined}
        onChange={({ target }) =>
          filters.type(id, target.value, !target.validity.badInput)
        }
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
      {hint === null ? null : (
        <p id={hintId} className="hint">
          {hint}
        </p>
      )}
      {/* Mounted even when empty, so a message appearing is announced. */}
      <p id={feedbackId} className="feedback" role="status">
        {message}
      </p>
    </div>
  );
}
