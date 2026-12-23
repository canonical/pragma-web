import type { ReactElement } from "react";
import { interceptSubmit } from "../../../../../../../utils/index.js";
import { useDataViewsRoot } from "../../../../../hooks/index.js";
import { HiddenQueryFields } from "../../../HiddenQueryFields/index.js";
import type { SearchFormProps } from "./types.js";

/**
 * The bar's field in a GET search form, where the navigation adapter
 * spells hrefs: its plain input submits the search as `q`, and every other
 * parameter, a refused clause the address carries among them, rides in
 * hidden fields, so a search keeps them. Once scripts run, the submission
 * is held. Without an address, the field stands alone.
 */
export default function SearchForm({
  hasHref,
  children,
}: SearchFormProps): ReactElement {
  const { provider } = useDataViewsRoot("DataViewsQueryBar");
  if (!hasHref) return <>{children}</>;
  return (
    <search className="search">
      <form method="get" onSubmit={interceptSubmit}>
        {children}
        <HiddenQueryFields provider={provider} />
      </form>
    </search>
  );
}
