import type { LeafNavItem } from "@canonical/react-ds-app";
import { graphql } from "react-relay";
import { type Environment, fetchQuery } from "relay-runtime";
import { COMPONENT_TIERS } from "#lib/graphBindings";
import type { SiteNavigationComponentsQuery } from "#relay/__generated__/SiteNavigationComponentsQuery.graphql.js";
import siteNavigationComponentsQuery from "#relay/__generated__/SiteNavigationComponentsQuery.graphql.js";

export type ComponentLink = {
  readonly uri: string;
  readonly name: string | null;
  readonly tier: string;
};

// Compiled ahead of the server import; the client populates the optional index
// once the reader enters the Components lens.
const querySource = (): unknown => graphql`
  query SiteNavigationComponentsQuery($count: Int!, $cursor: String) {
    components(first: $count, after: $cursor) {
      edges {
        node {
          name
          _meta {
            curie
          }
          tier {
            name
          }
        }
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`;
void querySource;

export async function loadComponentNavigation(
  environment: Environment,
  signal: AbortSignal,
): Promise<readonly ComponentLink[]> {
  const components: ComponentLink[] = [];
  let cursor: string | null = null;
  do {
    const page: SiteNavigationComponentsQuery["response"] | undefined =
      await fetchQuery<SiteNavigationComponentsQuery>(
        environment,
        siteNavigationComponentsQuery,
        { count: 100, cursor },
        { fetchPolicy: "store-or-network" },
      ).toPromise();
    if (!page || signal.aborted) break;
    for (const { node } of page.components.edges) {
      components.push({
        uri: node._meta.curie,
        name: node.name ?? null,
        tier: node.tier?.name ?? "Untiered",
      });
    }
    const next: string | null | undefined = page.components.pageInfo.endCursor;
    if (!page.components.pageInfo.hasNextPage || cursor === next) break;
    cursor = next ?? null;
  } while (cursor !== null);
  return components;
}

/** The class on a tier's label row inside the Components item. */
export const TIER_ROW_CLASS = "site-navigation-tier";

/**
 * The rows the Components section shows after its overview link: each
 * documented tier, in the catalog's order, as a label row followed by its
 * components sorted by name. SideNavigation nests one level only, so a tier
 * is a label row in the section's list rather than a disclosure of its own.
 */
export function componentNavItems(
  components: readonly ComponentLink[],
  hrefFor: (uri: string) => string,
): LeafNavItem[] {
  const buckets = new Map<string, { label: string; url: string }[]>();
  for (const { tier, name, uri } of components) {
    if (!buckets.has(tier)) buckets.set(tier, []);
    buckets.get(tier)?.push({ label: name ?? uri, url: hrefFor(uri) });
  }
  return COMPONENT_TIERS.flatMap(({ name, slug }) => {
    const links = buckets.get(name);
    if (!links?.length) return [];
    return [
      { key: `tier-${slug}`, label: name, className: TIER_ROW_CLASS },
      ...links.sort((a, b) => a.label.localeCompare(b.label, "en")),
    ];
  });
}
