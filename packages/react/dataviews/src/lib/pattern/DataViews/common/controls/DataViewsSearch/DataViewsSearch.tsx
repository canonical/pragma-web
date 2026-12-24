import {
  hasDestinations,
  QUERY_KEYS,
} from "@canonical/dataviews-core/bindings";
import { Button } from "@canonical/react-ds-global";
import { type ReactElement, useId } from "react";
import { interceptSubmit } from "../../../../../utils/index.js";
import { useAppliedSearch, useDataViewsRoot } from "../../../hooks/index.js";
import { HiddenQueryFields } from "../HiddenQueryFields/index.js";
import type { DataViewsSearchProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSearch/styles.css";

const componentCssClassName = "ds data-views-search";

/**
 * The search component serves as the entry point to a search experience,
 * allowing users to quickly find and access content by specifying a word or
 * phrase rather than manually navigating through an interface. It is almost
 * always used in conjunction with other components that enrich the search
 * experience and display results. Search is well-suited for documentation
 * sites, dashboards, and marketing websites where users need to locate specific
 * items efficiently. Use this component when users would benefit from a faster
 * alternative to manually browsing and scrolling through content.
 *
 * Applies each edit as it is typed, replacing the history entry, and is a GET
 * form before scripts run; where the navigation adapter spells no address, the
 * form waits for scripts. Throws outside a root, and where the root's source
 * declares no search.
 *
 * `import { DataViewsSearch } from "@canonical/dataviews-react";`
 *
 * @implements ds:global.subcomponent.search_input
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsSearch({
  label,
  className,
  id,
  ...rest
}: DataViewsSearchProps): ReactElement {
  const { provider, messages } = useDataViewsRoot("DataViewsSearch");
  if (provider.capabilities.search === null) {
    throw new Error(
      "DataViewsSearch requires a source that declares search; this provider's declares none",
    );
  }
  const applied = useAppliedSearch(provider);
  const generatedId = useId();
  const inputId = id ?? generatedId;
  // The GET form needs a destination; without one, scripts alone search.
  const linked = hasDestinations(provider);
  return (
    <search>
      <form
        method={linked ? "get" : undefined}
        className={[componentCssClassName, !linked && "scripted"]
          .filter(Boolean)
          .join(" ")}
        onSubmit={interceptSubmit}
      >
        <label htmlFor={inputId} className="label">
          {label ?? messages.search}
        </label>
        <input
          {...rest}
          id={inputId}
          // The props are the input's, the class name with them; the form
          // keeps the component's own.
          className={["input", className].filter(Boolean).join(" ")}
          type="search"
          name={linked ? QUERY_KEYS.search : undefined}
          value={applied}
          onChange={(event) => {
            provider.store.query.setSearch(event.target.value);
          }}
        />
        {linked && (
          <>
            <HiddenQueryFields provider={provider} />
            <Button type="submit" importance="secondary" className="submit">
              {messages.submitSearch}
            </Button>
          </>
        )}
      </form>
    </search>
  );
}
