import { readKeyPress } from "@canonical/dataviews-core/bindings";
import { DateInput, TextInput } from "@canonical/react-ds-global-form";
import type { ReactElement } from "react";
import { useId } from "react";
import type { TypedInputProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/TypedInput/styles.css";

const componentCssClassName = "ds data-views-quick-filter-typed";

/**
 * One typed value of a quick filter's panel: a labelled input showing the
 * value that applies at its address, a number in its largest display unit
 * with the reader's decimal separator, a date in a native date input. Enter,
 * or leaving the input, commits what was typed as one transition; emptied,
 * it removes the value. A value that does not read keeps the one that
 * applied: the input is marked invalid and described by why, until it is
 * typed again, and each commit that fails says why. A date with a part
 * cleared or half typed is incomplete, not a removal. Escape abandons what
 * is typed, and the input shows what applies again. Before scripts, in a
 * form, a number shows with a point, as the wire reads it.
 */
export default function TypedInput({
  kind,
  input: { id, label, value, fault, name },
  hintId,
  filters,
  className,
  ...rest
}: TypedInputProps): ReactElement {
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;
  const describedBy =
    [hintId, fault === null ? undefined : errorId]
      .filter((one) => one !== undefined)
      .join(" ") || undefined;
  const Input = kind === "date" ? DateInput : TextInput;

  return (
    <div
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {/* A text input's id goes to its wrapper, so the input is named by
          the label's id. */}
      <div className="field">
        <span id={labelId} className="label">
          {label}
        </span>
        <Input
          name={name ?? undefined}
          value={value}
          inputMode={kind === "number" ? "decimal" : undefined}
          data-control={id}
          aria-labelledby={labelId}
          aria-invalid={fault === null ? undefined : true}
          aria-describedby={describedBy}
          onChange={({ target }) =>
            // A date with a part cleared or half typed reads as empty.
            filters.type(id, target.value, !target.validity.badInput)
          }
          onKeyDown={(event) => {
            const press = readKeyPress(event.nativeEvent, event.currentTarget);
            if (filters.press(id, press)) event.preventDefault();
          }}
        />
      </div>
      {fault !== null && (
        <p id={errorId} className="error">
          {fault}
        </p>
      )}
    </div>
  );
}
