import { Button, Chip, Tabs } from "@canonical/react-ds-global";
import { useRouter, useSearchParam } from "@canonical/router-react";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { graphql, usePaginationFragment } from "react-relay";
import type { CatalogList_query$key } from "#relay/__generated__/CatalogList_query.graphql.js";
import catalogListFragmentNode from "#relay/__generated__/CatalogList_query.graphql.js";
import type { CatalogListPaginationQuery } from "#relay/__generated__/CatalogListPaginationQuery.graphql.js";
import { CatalogItem } from "../CatalogItem/index.js";
import {
  CATALOG_TIERS,
  type CatalogTierName,
  type CatalogTierSlug,
  findCatalogTier,
  parseCatalogSearch,
} from "../catalogFilters.js";
import { CATALOG_MAX_PAGES, CATALOG_PAGE_SIZE } from "../catalogQuery.js";
import type { CatalogListProps } from "./types.js";
import "./styles.css";

/**
 * Codegen source of truth for `CatalogList_query` (see `EntityHeader` for
 * the native-import rationale). The `@connection` key + `@refetchable`
 * generate `CatalogListPaginationQuery`, which the route's `warm` and the
 * loader below both use to read every page. Never invoked.
 */
const catalogListFragmentSource = (): unknown => graphql`
  fragment CatalogList_query on Query
  @argumentDefinitions(
    count: { type: "Int!" }
    cursor: { type: "String" }
  )
  @refetchable(queryName: "CatalogListPaginationQuery") {
    components(first: $count, after: $cursor)
      @connection(key: "CatalogList_components") {
      edges {
        node {
          uri
          tier {
            name
          }
          ...CatalogItem_component
        }
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`;
void catalogListFragmentSource;

const componentCssClassName = "ds catalog-list";

const ALL_TIER_NAMES: readonly CatalogTierName[] = CATALOG_TIERS.map(
  (tier) => tier.name,
);

/** The tabs variant's address for a tier (`undefined` = the "All" tab). */
const useTabHref = (): ((slug: CatalogTierSlug | undefined) => string) => {
  const router = useRouter();
  return (slug) =>
    router.buildPath("components", {
      search: slug ? { filters: "tabs", tier: slug } : { filters: "tabs" },
    });
};

/**
 * The tabs' link renderer: a real anchor (so a tab still opens in a new
 * window), whose plain click swaps the `tier` search param in place — a
 * filter, not a navigation, so focus and scroll stay on the tab.
 */
const TierTabLink = ({
  href,
  className,
  children,
  "aria-current": ariaCurrent,
}: {
  href?: string;
  className?: string;
  children?: React.ReactNode;
  "aria-current"?: React.AriaAttributes["aria-current"];
}): React.ReactElement => {
  const router = useRouter();
  return (
    <a
      aria-current={ariaCurrent}
      className={className}
      href={href}
      onClick={(event) => {
        if (
          !href ||
          event.button !== 0 ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        ) {
          return;
        }
        event.preventDefault();
        const tier = new URL(href, "https://router.local").searchParams.get(
          "tier",
        );
        router.setSearchParams({ filters: "tabs", tier });
      }}
    >
      {children}
    </a>
  );
};

/**
 * The catalog: a tier filter above a flat list of entries on the shared
 * page ruler. Only the tiers in `CATALOG_TIERS` are shown, in that order.
 *
 * The filter is only honest over the whole catalog, so the list never shows
 * a partial connection: the route's `warm` reads every page before the
 * server renders, and if a page is still missing (a client navigation that
 * did not wait for `warm`), the list says it is loading and reads on until
 * the connection has no next page.
 *
 * `?filters=chips` (default) shows multi-select chips with "Select all" and
 * "Clear selection"; `?filters=tabs` shows single-select tabs with "All"
 * first, the selection in `?tier=`. Both read the URL the same way on the
 * server and the client.
 */
const CatalogList = ({
  className,
  query,
}: CatalogListProps): React.ReactElement => {
  const { data, hasNext, isLoadingNext, loadNext } = usePaginationFragment<
    CatalogListPaginationQuery,
    CatalogList_query$key
  >(catalogListFragmentNode, query);
  const search = parseCatalogSearch({
    filters: useSearchParam("filters"),
    tier: useSearchParam("tier"),
  });
  const tabHref = useTabHref();
  const [selected, setSelected] = useState<ReadonlySet<CatalogTierName>>(
    () => new Set(ALL_TIER_NAMES),
  );
  const [loadError, setLoadError] = useState<Error | null>(null);
  const pagesRequested = useRef(0);

  useEffect(() => {
    if (!hasNext || isLoadingNext || loadError) return;
    if (pagesRequested.current >= CATALOG_MAX_PAGES) return;
    pagesRequested.current += 1;
    loadNext(CATALOG_PAGE_SIZE, {
      onComplete: (error) => {
        if (error) setLoadError(error);
      },
    });
  }, [hasNext, isLoadingNext, loadError, loadNext]);

  const nodes = useMemo(() => {
    const byTier = new Map<
      CatalogTierName,
      (typeof data.components.edges)[number]["node"][]
    >();
    for (const { node } of data.components.edges) {
      const tier = findCatalogTier(node.tier?.name);
      if (!tier) continue;
      const bucket = byTier.get(tier.name) ?? [];
      bucket.push(node);
      byTier.set(tier.name, bucket);
    }
    return CATALOG_TIERS.flatMap((tier) =>
      (byTier.get(tier.name) ?? []).map((node) => ({ node, tier })),
    );
  }, [data.components.edges]);

  const classNames = [componentCssClassName, className]
    .filter(Boolean)
    .join(" ");

  if (hasNext) {
    return (
      <div className={classNames}>
        {loadError ? (
          <p className="catalog-status" role="alert">
            Some components could not be loaded.{" "}
            <Button
              onClick={() => {
                pagesRequested.current = 0;
                setLoadError(null);
              }}
              variant="link"
            >
              Try again
            </Button>
          </p>
        ) : (
          <p className="catalog-status" role="status">
            Loading the catalog…
          </p>
        )}
      </div>
    );
  }

  const tabTier = search.tier
    ? CATALOG_TIERS.find((tier) => tier.slug === search.tier)
    : undefined;
  const visible = nodes.filter(({ tier }) =>
    search.filters === "tabs"
      ? !tabTier || tier.name === tabTier.name
      : selected.has(tier.name),
  );

  const toggle = (name: CatalogTierName): void => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  return (
    <div className={classNames}>
      {search.filters === "tabs" ? (
        <Tabs
          LinkComponent={TierTabLink}
          aria-label="Filter by tier"
          className="catalog-filters"
          currentUrl={tabHref(tabTier?.slug)}
          navigationRoot={{
            key: "tiers",
            label: "Tiers",
            items: [
              { key: "all", label: "All", url: tabHref(undefined) },
              ...CATALOG_TIERS.map((tier) => ({
                key: tier.slug,
                label: tier.name,
                url: tabHref(tier.slug),
              })),
            ],
          }}
        />
      ) : (
        <fieldset
          aria-label="Filter by tier"
          className="catalog-filters catalog-chips"
        >
          {CATALOG_TIERS.map((tier) => (
            <Chip
              aria-pressed={selected.has(tier.name)}
              className="catalog-chip"
              key={tier.slug}
              onClick={() => {
                toggle(tier.name);
              }}
              value={tier.name}
            />
          ))}
          <span className="catalog-chip-actions">
            <Button
              importance="tertiary"
              onClick={() => {
                setSelected(new Set(ALL_TIER_NAMES));
              }}
              variant="link"
            >
              Select all
            </Button>
            <Button
              importance="tertiary"
              onClick={() => {
                setSelected(new Set());
              }}
              variant="link"
            >
              Clear selection
            </Button>
          </span>
        </fieldset>
      )}
      <p aria-live="polite" className="catalog-count" role="status">
        {visible.length === 1 ? "1 component" : `${visible.length} components`}
      </p>
      {visible.length === 0 ? (
        <p className="catalog-empty">
          {nodes.length === 0
            ? "No components in the catalog."
            : search.filters === "tabs"
              ? "No components in this tier."
              : "No tiers selected. Choose a tier, or select all, to show components."}
        </p>
      ) : (
        <ul className="catalog-entries">
          {visible.map(({ node }) => (
            <CatalogItem component={node} key={node.uri} />
          ))}
        </ul>
      )}
    </div>
  );
};

export default CatalogList;
