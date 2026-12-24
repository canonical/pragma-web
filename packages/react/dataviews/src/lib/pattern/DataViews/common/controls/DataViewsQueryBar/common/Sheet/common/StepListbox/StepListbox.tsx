import { type ReactElement, useId } from "react";
import type { StepListboxProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/common/StepListbox/styles.css";

const componentCssClassName = "ds data-views-query-bar-step-listbox";

/**
 * One step of "Add filter" as a full-width listbox, named by the step:
 * the fields, a field's operators or its values. Each option is a stop of
 * its own in turn, and is chosen by a click; the walk around it hears the
 * keys. With several values the listbox is multiselectable. `aria-selected`
 * marks only an option chosen, and an option's hint is part of its name,
 * after a comma. With no option, the list itself holds the stop and says why.
 */
export default function StepListbox({
  list,
  onChoose,
  className,
  "aria-describedby": describedBy,
  ...rest
}: StepListboxProps): ReactElement {
  const baseId = useId();
  const { multiple, options, emptyText, tabStop } = list;
  const emptyId = `${baseId}-empty`;
  return (
    <>
      <div
        {...rest}
        role="listbox"
        aria-label={list.label}
        aria-multiselectable={multiple || undefined}
        aria-busy={list.loading || undefined}
        aria-describedby={emptyText === null ? describedBy : emptyId}
        data-control={list.id}
        tabIndex={tabStop === list.id ? 0 : undefined}
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
      >
        {options.map(({ id, label, hint, name, selected }, index) => (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the walk around it hears the keys
          <div
            key={id}
            id={`${baseId}-${index}`}
            role="option"
            className="option"
            data-control={id}
            tabIndex={id === tabStop ? 0 : -1}
            // One name, so no browser spaces the hint's comma apart.
            aria-label={name}
            // Several: every option says whether it is chosen. One: only
            // the option chosen says so.
            aria-selected={multiple ? selected : selected || undefined}
            onClick={() => onChoose(id)}
          >
            {multiple && <span className="mark" aria-hidden="true" />}
            <span className="label">{label}</span>
            {hint !== null && <span className="hint">{hint}</span>}
          </div>
        ))}
      </div>
      {emptyText !== null && (
        <span id={emptyId} className="empty">
          {emptyText}
        </span>
      )}
    </>
  );
}
