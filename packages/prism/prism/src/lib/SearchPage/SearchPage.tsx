import { Button } from "@canonical/react-ds-global";
import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { Link, useRoute, useRouter } from "@canonical/router-react";
import { type ReactElement, Suspense, useId, useMemo } from "react";
import { readLenses } from "../lens/index.js";
import { SearchBoundary } from "../SearchBoundary/index.js";
import { filterLenses, searchVariables } from "../search/index.js";
import { ThingResults } from "../ThingResults/index.js";
import type { SearchPageProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-search-page";

/**
 * The search page: what the command palette does, at its own address, for a
 * reader without scripts. It reads the query from the address's `q`, and its
 * form sends a new one there with a plain GET, so it works the same rendered
 * on the server or in the browser.
 *
 * With `graph`, it also lists the things the graph's `search` field finds,
 * each drawn as a `Row`; the search route's `warm` fetches them with
 * `warmSearch`, so the server renders them.
 */
export default function SearchPage({
  items,
  graph = false,
  className,
  ...props
}: SearchPageProps): ReactElement {
  const router = useRouter<RouteMap, AnyRoute | undefined>();
  const location = useRoute();
  const lenses = useMemo(() => readLenses(router, items), [router, items]);
  const query = location.searchParams.get("q") ?? "";
  const results = filterLenses(lenses, query);
  const variables = graph ? searchVariables(query) : undefined;
  const id = useId();

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      <h1 className={`${componentCssClassName}-heading`} id={`${id}-heading`}>
        Search
      </h1>
      <search>
        <form
          action={location.pathname}
          className={`${componentCssClassName}-form`}
          method="get"
        >
          <label className={`${componentCssClassName}-label`} htmlFor={id}>
            {graph ? "Search the site" : "Search the lenses"}
          </label>
          <input
            className={`${componentCssClassName}-input`}
            defaultValue={query}
            id={id}
            key={query}
            name="q"
            type="search"
          />
          <Button type="submit">Search</Button>
        </form>
      </search>
      <p className={`${componentCssClassName}-count`} role="status">
        {results.length === 1 ? "1 lens" : `${results.length} lenses`}
        {query ? ` match “${query}”` : ""}
      </p>
      <ul className={`${componentCssClassName}-results`}>
        {results.map(({ name, label }) => (
          <li className={`${componentCssClassName}-result`} key={name}>
            <Link to={name}>{label}</Link>
          </li>
        ))}
      </ul>
      {variables ? (
        <SearchBoundary
          fallback={
            <p className={`${componentCssClassName}-count`} role="status">
              Search is unavailable.
            </p>
          }
          text={variables.text}
        >
          <Suspense
            fallback={
              <p className={`${componentCssClassName}-count`}>Searching…</p>
            }
          >
            <ThingResults query={query.trim()} variables={variables} />
          </Suspense>
        </SearchBoundary>
      ) : null}
    </section>
  );
}
