import { Button } from "@canonical/react-ds-global";
import { type ReactElement, useCallback, useRef } from "react";
import { useFocusReport, useMergedRef } from "../../../../../hooks/index.js";
import { interceptSubmit } from "../../../../../utils/index.js";
import { useDataViewsRoot } from "../../../hooks/index.js";
import { FilterControl, LinkRefusals } from "./common/index.js";
import { useFilters } from "./hooks/index.js";
import type { DataViewsFiltersProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/styles.css";

const componentCssClassName = "ds data-views-filters";

/**
 * The collection's query-editing controls, offered as the provider's schema
 * and source allow: a GET form before scripts, each edit applied after.
 *
 * `import { DataViewsFilters } from "@canonical/dataviews-react";`
 *
 * @implements ds:apps.subcomponent.data_views-filters
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsFilters({
  label,
  primary,
  className,
  ref,
  ...rest
}: DataViewsFiltersProps): ReactElement {
  const root = useDataViewsRoot("DataViewsFilters");
  const { messages } = root;
  const formRef = useRef<HTMLFormElement>(null);
  const attachForm = useCallback((form: HTMLFormElement) => {
    formRef.current = form;
    return () => {
      formRef.current = null;
    };
  }, []);
  const mergedRef = useMergedRef(attachForm, { ref });
  const { filters, state, moreRef, summaryRef } = useFilters(formRef, root, {
    primary,
  });
  const watch = useMergedRef<HTMLFieldSetElement>(
    useFocusReport(filters, { atOnce: true }),
  );
  const { groupId, controls, more, refusals, hidden } = state;
  return (
    <form
      {...rest}
      ref={mergedRef}
      // The GET form needs an address; without one, scripts alone filter.
      method={hidden === null ? undefined : "get"}
      className={[
        componentCssClassName,
        hidden === null && "scripted",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      onSubmit={(event) => {
        interceptSubmit(event);
        filters.submit();
      }}
    >
      {/* Focusable from code, never by Tab: where focus goes when a control
          that had it leaves, or is disabled. */}
      <fieldset
        ref={watch}
        className="group"
        tabIndex={-1}
        data-control={groupId}
      >
        <legend className="legend">{label ?? messages.filters}</legend>
        {controls.map((control) => (
          <FilterControl key={control.id} control={control} filters={filters} />
        ))}
        {/* A reader may open it before scripts take over, so its open state
            may differ from the server's without a mismatch. */}
        {more === null ? null : (
          <details
            ref={moreRef}
            suppressHydrationWarning
            className="more"
            open={more.open}
            onToggle={({ currentTarget }) =>
              filters.setMoreOpen(currentTarget.open)
            }
          >
            <summary ref={summaryRef} className="summary">
              {messages.moreFilters}
            </summary>
            {more.controls.map((control) => (
              <FilterControl
                key={control.id}
                control={control}
                filters={filters}
              />
            ))}
          </details>
        )}
      </fieldset>
      {refusals.length === 0 ? null : (
        <LinkRefusals refusals={refusals} filters={filters} />
      )}
      {hidden === null ? null : (
        <>
          {hidden.map(({ key, name, value }) => (
            <input key={key} type="hidden" name={name} value={value} />
          ))}
          <Button type="submit" importance="secondary" className="submit">
            {messages.submitFilters}
          </Button>
        </>
      )}
    </form>
  );
}
