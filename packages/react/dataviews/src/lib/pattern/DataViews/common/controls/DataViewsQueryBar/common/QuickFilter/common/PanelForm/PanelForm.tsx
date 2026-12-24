import { Button } from "@canonical/react-ds-global";
import type { ReactElement } from "react";
import { useIsHydrated } from "../../../../../../../../../hooks/index.js";
import { interceptSubmit } from "../../../../../../../../../utils/index.js";
import { useDataViewsRoot } from "../../../../../../../hooks/index.js";
import type { PanelFormProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/PanelForm/styles.css";

const componentCssClassName = "ds data-views-quick-filter-form";

/**
 * A quick filter's panel as a GET form, where the navigation adapter
 * spells hrefs: its controls submit the clauses they stand for, and every
 * other parameter rides in hidden fields, so Apply changes only what the
 * panel shows. Before scripts run, Apply submits it; once they run, Apply
 * and the hidden fields go, the submission is held, and each control commits
 * as it changes. Without an address, the controls stand alone.
 */
export default function PanelForm({
  hidden,
  hasHref,
  children,
  className,
  ...rest
}: PanelFormProps): ReactElement {
  const { messages } = useDataViewsRoot("DataViewsQueryBar");
  const hydrated = useIsHydrated();
  if (!hasHref) return <>{children}</>;
  return (
    <form
      {...rest}
      method="get"
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      onSubmit={interceptSubmit}
    >
      {children}
      {!hydrated && (
        <>
          {hidden?.map(({ key, name, value }) => (
            <input key={key} type="hidden" name={name} value={value} />
          ))}
          <Button type="submit" importance="secondary" className="apply">
            {messages.submitQuickFilter}
          </Button>
        </>
      )}
    </form>
  );
}
