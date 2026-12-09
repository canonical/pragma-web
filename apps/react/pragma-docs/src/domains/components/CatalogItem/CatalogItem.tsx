import { Link } from "@canonical/router-react";
import type React from "react";
import { useMemo } from "react";
import { graphql, useFragment } from "react-relay";
import type { CatalogItem_component$key } from "#relay/__generated__/CatalogItem_component.graphql.js";
import catalogItemFragmentNode from "#relay/__generated__/CatalogItem_component.graphql.js";
import CatalogItemPreview from "./CatalogItemPreview.js";
import toTeaser from "./toTeaser.js";
import type { CatalogItemProps } from "./types.js";
import "./styles.css";

/**
 * Codegen source of truth for `CatalogItem_component` (see `EntityHeader`
 * for the native-import rationale: this module rides the server bricks'
 * native import chain through the catalog route). Never invoked.
 */
const catalogItemFragmentSource = (): unknown => graphql`
  fragment CatalogItem_component on Component {
    uri
    _meta {
      curie
    }
    name
    summary
  }
`;
void catalogItemFragmentSource;

const componentCssClassName = "ds catalog-item";

/**
 * One catalog entry: the theme-matched screenshot, the component's name and
 * a plain-text summary teaser, close together under a hairline rule. The
 * name links to the entity page (router-react `Link`, so hover-prefetch
 * warms the store through the route's `warmRouteQuery` hook) and its hit
 * area stretches over the whole entry, so the entry holds exactly one link.
 * The `params` round-trip is pinned to `resolveChipHref` by the D31 test in
 * `routeQueries.tests.ts` — entries and chips land on the same address.
 */
const CatalogItem = ({
  className,
  component,
}: CatalogItemProps): React.ReactElement => {
  const data = useFragment<CatalogItem_component$key>(
    catalogItemFragmentNode,
    component,
  );
  const title = data.name ?? data._meta.curie;
  const teaser = useMemo(
    () => (data.summary ? toTeaser(data.summary) : ""),
    [data.summary],
  );

  return (
    <li
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <CatalogItemPreview curie={data._meta.curie} title={title} />
      <h2 className="catalog-item-name">
        <Link params={{ uri: data._meta.curie }} to="componentEntity">
          {title}
        </Link>
      </h2>
      {teaser ? <p className="catalog-item-summary">{teaser}</p> : null}
    </li>
  );
};

export default CatalogItem;
