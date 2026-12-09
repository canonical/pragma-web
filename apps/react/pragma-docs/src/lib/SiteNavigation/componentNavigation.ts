import type { ExpandableNavItem, LeafNavItem } from "@canonical/react-ds-app";
import { graphql } from "react-relay";
import { type Environment, fetchQuery } from "relay-runtime";
import { COMPONENT_TIERS, findComponentTier } from "#lib/graphBindings";
import type { SiteNavigationComponentsQuery } from "#relay/__generated__/SiteNavigationComponentsQuery.graphql.js";
import siteNavigationComponentsQuery from "#relay/__generated__/SiteNavigationComponentsQuery.graphql.js";
import {
  hiddenFromCatalog,
  namedPartsOf,
} from "../../domains/components/catalogVisibility.js";

/** A part or family member the graph names on a component's page. */
export type RelatedLink = {
  /** The CURIE the component route takes. */
  readonly uri: string;
  readonly name: string | null;
};

export type ComponentLink = {
  /** The CURIE the component route takes. */
  readonly uri: string;
  /** The graph's URI, which `catalogVisibility` reads. */
  readonly graphUri: string;
  readonly name: string | null;
  readonly tier: string;
  /** Graph `subcomponents`: the parts the detail page lists under Parts. */
  readonly parts: readonly (RelatedLink & { readonly graphUri: string })[];
  /** Graph `specializedBies`: the family members under Specialized by. */
  readonly specializedBy: readonly RelatedLink[];
  /** Whether the graph says this component specializes another. */
  readonly inherits: boolean;
};

// Compiled ahead of the server import; the client populates the optional index
// once the reader enters the Components lens. The structure fields are the
// ones the catalog reads to hide parts and family members, plus the edges
// the detail page's Anatomy section lists them from.
const querySource = (): unknown => graphql`
  query SiteNavigationComponentsQuery($count: Int!, $cursor: String) {
    components(first: $count, after: $cursor) {
      edges {
        node {
          uri
          name
          _meta {
            curie
          }
          tier {
            name
          }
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
        graphUri: node.uri,
        name: node.name ?? null,
        tier: node.tier?.name ?? "Untiered",
        parts: node.subcomponents.edges.map(({ node: part }) => ({
          uri: part._meta.curie,
          graphUri: part.uri,
          name: part.name ?? null,
        })),
        specializedBy: node.specializedBies.edges.map(({ node: member }) => ({
          uri: member._meta.curie,
          name: member.name ?? null,
        })),
        inherits: node.inheritsFroms.edges.length > 0,
      });
    }
    const next: string | null | undefined = page.components.pageInfo.endCursor;
    if (!page.components.pageInfo.hasNextPage || cursor === next) break;
    cursor = next ?? null;
  } while (cursor !== null);
  return components;
}

/** The class on a tier's disclosure inside the Components section. */
export const TIER_CLASS = "site-navigation-tier";

/** The class on a part or family member nested under its parent. */
export const CHILD_CLASS = "site-navigation-child";

const byLabel = (a: LeafNavItem, b: LeafNavItem): number =>
  (a.label ?? "").localeCompare(b.label ?? "", "en");

/**
 * The parts and family members to nest under a component: the entries its
 * detail page lists (graph `subcomponents` and `specializedBies`) and the
 * ones named by the part convention (`catalogVisibility`), which the graph
 * does not list. Only those the tier lists leave out; sorted by name.
 */
function hiddenChildren(
  component: ComponentLink,
  entries: readonly (ComponentLink & { readonly curie: string })[],
  listed: ReadonlySet<string>,
): RelatedLink[] {
  const children = new Map<string, RelatedLink>();
  const add = ({ uri, name }: RelatedLink): void => {
    if (!children.has(uri)) children.set(uri, { uri, name });
  };
  for (const part of component.parts) add(part);
  // A family member the tier lists still shows there, not nested.
  for (const member of component.specializedBy) {
    if (!listed.has(member.uri)) add(member);
  }
  for (const part of namedPartsOf(component.uri, entries)) add(part);
  return [...children.values()];
}

/**
 * The tiers the Components section discloses after its overview link: each
 * documented tier, in the catalog's order, as an expandable group of its
 * components sorted by name. This is the accordion's second level: the
 * tiers are SideNavigation's own expandable rows, which disclose without
 * navigating.
 *
 * The catalog's visibility rule applies: parts and family members are not
 * listed at the top level of a tier. While `currentUrl` is a parent's page,
 * or the page of one of its parts or family members, they are listed under
 * the parent instead (`CHILD_CLASS` rows), linking to their pages.
 */
export function componentNavItems(
  components: readonly ComponentLink[],
  hrefFor: (uri: string) => string,
  currentUrl?: string,
): ExpandableNavItem[] {
  const hidden = hiddenFromCatalog(
    components.map((component) => ({
      uri: component.graphUri,
      curie: component.uri,
      subcomponentUris: component.parts.map((part) => part.graphUri),
      inherits: component.inherits,
    })),
  );
  const buckets = new Map<string, { label: string; items: LeafNavItem[] }[]>();
  const entries = components.map((component) => ({
    ...component,
    curie: component.uri,
  }));
  const listed = new Set(
    components
      .filter((component) => !hidden.has(component.graphUri))
      .map((component) => component.uri),
  );
  for (const component of entries) {
    const documented = findComponentTier(component.tier);
    if (!documented || hidden.has(component.graphUri)) continue;
    const url = hrefFor(component.uri);
    const children = hiddenChildren(component, entries, listed)
      .map((child) => ({
        label: child.name ?? child.uri,
        url: hrefFor(child.uri),
        className: CHILD_CLASS,
      }))
      .sort(byLabel);
    const open =
      currentUrl !== undefined &&
      (url === currentUrl ||
        children.some((child) => child.url === currentUrl));
    const label = component.name ?? component.uri;
    const bucket = buckets.get(documented.slug) ?? [];
    bucket.push({ label, items: [{ label, url }, ...(open ? children : [])] });
    buckets.set(documented.slug, bucket);
  }
  return COMPONENT_TIERS.flatMap(({ label, slug }) => {
    const entries = buckets.get(slug);
    if (!entries?.length) return [];
    return [
      {
        key: `tier-${slug}`,
        label,
        className: TIER_CLASS,
        items: entries
          .sort((a, b) => a.label.localeCompare(b.label, "en"))
          .flatMap((entry) => entry.items),
      },
    ];
  });
}
