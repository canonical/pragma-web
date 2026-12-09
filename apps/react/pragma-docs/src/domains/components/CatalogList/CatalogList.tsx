import { Accordion, Button, Chip, Tabs } from "@canonical/react-ds-global";
import { SwitchInput } from "@canonical/react-ds-global-form";
import { useRouter, useSearchParam } from "@canonical/router-react";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { graphql, usePaginationFragment } from "react-relay";
import type { CatalogList_query$key } from "#relay/__generated__/CatalogList_query.graphql.js";
import catalogListFragmentNode from "#relay/__generated__/CatalogList_query.graphql.js";
import type { CatalogListPaginationQuery } from "#relay/__generated__/CatalogListPaginationQuery.graphql.js";
import {
  CatalogItem,
  type CatalogItemHeadingLevel,
} from "../CatalogItem/index.js";
import {
  CATALOG_GROUPS,
  type CatalogGroupId,
  catalogGroupOf,
} from "../catalogCategories.js";
import {
  CATALOG_TIERS,
  type CatalogGrouping,
  type CatalogLayout,
  type CatalogTierSlug,
  findCatalogTier,
  formatCatalogTiers,
  invertCatalogTiers,
  parseCatalogSearch,
  pressedCatalogTiers,
  toggleCatalogTier,
} from "../catalogFilters.js";
import { CATALOG_MAX_PAGES, CATALOG_PAGE_SIZE } from "../catalogQuery.js";
import { hiddenFromCatalog } from "../catalogVisibility.js";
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
          _meta {
            curie
          }
          tier {
            name
          }
          # The facts catalogVisibility reads to leave out parts and
          # family members, and the edges and names the side navigation
          # nests them from: asked for here with the same arguments as its
          # own query, so its index reads from the store the server filled.
          subcomponents(first: 100) {
            edges {
              node {
                uri
                name
                _meta {
                  curie
                }
              }
            }
          }
          specializedBies(first: 100) {
            edges {
              node {
                name
                _meta {
                  curie
                }
              }
            }
          }
          inheritsFroms(first: 1) {
            edges {
              node {
                uri
              }
            }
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

/**
 * The tabs variant's address for a tier, keeping a non-default layout and
 * the category grouping.
 */
const useTabHref = (
  layout: CatalogLayout,
  groups: CatalogGrouping,
): ((slug: CatalogTierSlug) => string) => {
  const router = useRouter();
  return (slug) =>
    router.buildPath("components", {
      search: {
        filters: "tabs",
        ...(groups === "category" ? { groups } : {}),
        ...(layout === "thumbnails" ? {} : { layout }),
        tier: slug,
      },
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
 * `?filters=chips` (default) shows multi-select chips, the selection in
 * `?tiers=`, with "Clear selection" and "Invert" beside the chips. All chips
 * start pressed and every tier shows (no `tiers` param); a click isolates
 * that tier, later clicks add or remove tiers, and turning the last chip off
 * returns to all on. Clear selection and Invert appear only once narrowed.
 * `?filters=tabs` shows one tier at a time, Global first, the
 * tier in `?tier=`. `?layout=thumbnails` (default; `flat` is an alias),
 * `list` or `cards` picks the entry presentation. All of it is read from the
 * URL, the same way on the server and the client.
 *
 * Within the filter, entries sit under their group (`catalogCategories`),
 * each group a Pragma Accordion item, all open at first. Parts and family
 * members are left out (`catalogVisibility`).
 */
const CatalogList = ({
  className,
  query,
}: CatalogListProps): React.ReactElement => {
  const { data, hasNext, isLoadingNext, loadNext } = usePaginationFragment<
    CatalogListPaginationQuery,
    CatalogList_query$key
  >(catalogListFragmentNode, query);
  const router = useRouter();
  const search = parseCatalogSearch({
    filters: useSearchParam("filters"),
    groups: useSearchParam("groups"),
    layout: useSearchParam("layout"),
    tier: useSearchParam("tier"),
    tiers: useSearchParam("tiers"),
  });
  const tabHref = useTabHref(search.layout, search.groups);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [closed, setClosed] = useState<ReadonlySet<CatalogGroupId>>(
    () => new Set(),
  );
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
    const hidden = hiddenFromCatalog(
      data.components.edges.map(({ node }) => ({
        uri: node.uri,
        curie: node._meta.curie,
        subcomponentUris: node.subcomponents.edges.map((edge) => edge.node.uri),
        inherits: node.inheritsFroms.edges.length > 0,
      })),
    );
    const byTier = new Map<
      CatalogTierSlug,
      (typeof data.components.edges)[number]["node"][]
    >();
    for (const { node } of data.components.edges) {
      const tier = findCatalogTier(node.tier?.name);
      if (!tier || hidden.has(node.uri)) continue;
      const bucket = byTier.get(tier.slug) ?? [];
      bucket.push(node);
      byTier.set(tier.slug, bucket);
    }
    return CATALOG_TIERS.flatMap((tier) =>
      (byTier.get(tier.slug) ?? []).map((node) => ({ node, tier })),
    );
  }, [data.components.edges]);

  const classNames = [
    componentCssClassName,
    `catalog-layout-${search.layout}`,
    className,
  ]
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

  const selected: ReadonlySet<CatalogTierSlug> = new Set(
    pressedCatalogTiers(search.tiers),
  );
  const allOn = search.tiers.length === 0;
  const visible = nodes.filter(({ tier }) =>
    search.filters === "tabs"
      ? tier.slug === search.tier
      : selected.has(tier.slug),
  );
  const select = (tiers: readonly CatalogTierSlug[]): void => {
    router.setSearchParams({ tiers: formatCatalogTiers(tiers) });
  };

  const entryList = (
    entries: typeof visible,
    headingLevel: CatalogItemHeadingLevel,
  ): React.ReactElement => (
    <ul className="catalog-entries">
      {entries.map(({ node }) => (
        <CatalogItem
          component={node}
          headingLevel={headingLevel}
          key={node.uri}
          layout={search.layout}
        />
      ))}
    </ul>
  );

  return (
    <div className={classNames}>
      <div className="catalog-filter-row">
        {search.filters === "tabs" ? (
          <Tabs
            LinkComponent={TierTabLink}
            aria-label="Filter by tier"
            className="catalog-filters"
            currentUrl={tabHref(search.tier)}
            navigationRoot={{
              key: "tiers",
              label: "Tiers",
              items: CATALOG_TIERS.map((tier) => ({
                key: tier.slug,
                label: tier.label,
                url: tabHref(tier.slug),
              })),
            }}
          />
        ) : (
          <fieldset
            aria-label="Filter by tier"
            className="catalog-filters catalog-chips"
          >
            {CATALOG_TIERS.map((tier) => (
              <Chip
                aria-pressed={selected.has(tier.slug)}
                className="catalog-chip"
                key={tier.slug}
                onClick={() => {
                  select(toggleCatalogTier(search.tiers, tier.slug));
                }}
                value={tier.label}
              />
            ))}
            {/* Clear selection and Invert act on a narrowed selection, so all on hides them. */}
            {allOn ? null : (
              <span className="catalog-chip-actions">
                <Button
                  importance="tertiary"
                  onClick={() => {
                    select([]);
                  }}
                  variant="link"
                >
                  Clear selection
                </Button>
                <Button
                  importance="tertiary"
                  onClick={() => {
                    select(invertCatalogTiers(search.tiers));
                  }}
                  variant="link"
                >
                  Invert
                </Button>
              </span>
            )}
          </fieldset>
        )}
        <span className="catalog-grouping">
          <SwitchInput
            checked={search.groups === "category"}
            id="catalog-by-category"
            onChange={(event) => {
              router.setSearchParams({
                groups: event.currentTarget.checked ? "category" : null,
              });
            }}
          />
          <label htmlFor="catalog-by-category">By category</label>
        </span>
      </div>
      <p aria-live="polite" className="catalog-count" role="status">
        {visible.length === 1 ? "1 component" : `${visible.length} components`}
      </p>
      {visible.length === 0 ? (
        <p className="catalog-empty">
          {nodes.length === 0
            ? "No components in the catalog."
            : "No components in this tier."}
        </p>
      ) : search.groups === "none" ? (
        entryList(visible, 2)
      ) : (
        <Accordion className="catalog-groups">
          {CATALOG_GROUPS.map((group) => {
            const entries = visible.filter(
              ({ node }) => catalogGroupOf(node._meta.curie) === group.id,
            );
            if (entries.length === 0) return null;
            return (
              <Accordion.Item
                className="catalog-group"
                data-group={group.id}
                expanded={!closed.has(group.id)}
                heading={
                  // Pragma's own h6 styling; aria-level keeps the outline
                  // (page h1, group, then entry h3).
                  <h6 aria-level={2} className="catalog-group-title">
                    {group.label}
                  </h6>
                }
                key={group.id}
                onExpandedChange={(expanded) => {
                  setClosed((current) => {
                    if (expanded === !current.has(group.id)) return current;
                    const next = new Set(current);
                    if (expanded) next.delete(group.id);
                    else next.add(group.id);
                    return next;
                  });
                }}
              >
                {entryList(entries, 3)}
              </Accordion.Item>
            );
          })}
        </Accordion>
      )}
    </div>
  );
};
export default CatalogList;
