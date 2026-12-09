import { Link } from "@canonical/router-react";
import type React from "react";
import { graphql, useFragment } from "react-relay";
import type { CatalogItem_component$key } from "#relay/__generated__/CatalogItem_component.graphql.js";
import catalogItemFragmentNode from "#relay/__generated__/CatalogItem_component.graphql.js";
import CatalogItemPreview from "./CatalogItemPreview.js";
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
  }
`;
void catalogItemFragmentSource;

const componentCssClassName = "ds catalog-item";

/**
 * One catalog entry. Thumbnails and cards show the theme-matched screenshot
 * above the component's name; the list shows the name only. No summary
 * excerpt in any layout. The name links to the entity page (router-react
 * `Link`, so hover-prefetch warms the store through the route's
 * `warmRouteQuery` hook); with a screenshot its hit area stretches over the
 * whole entry, so the entry holds exactly one link. The `params` round-trip
 * is pinned to `resolveChipHref` by the D31 test in `routeQueries.tests.ts`
 * — entries and chips land on the same address.
 */
const CatalogItem = ({
  className,
  component,
  layout = "thumbnails",
  headingLevel = 3,
}: CatalogItemProps): React.ReactElement => {
  const data = useFragment<CatalogItem_component$key>(
    catalogItemFragmentNode,
    component,
  );
  const title = data.name ?? data._meta.curie;
  const link = (
    <Link params={{ uri: data._meta.curie }} to="componentEntity">
      {title}
    </Link>
  );
  const classNames = [componentCssClassName, className]
    .filter(Boolean)
    .join(" ");

  if (layout === "list") {
    return <li className={`${classNames} catalog-item-link`}>{link}</li>;
  }

  return (
    <li className={classNames}>
      <CatalogItemPreview curie={data._meta.curie} title={title} />
      {headingLevel === 2 ? (
        <h2 className="catalog-item-name">{link}</h2>
      ) : (
        <h3 className="catalog-item-name">{link}</h3>
      )}
    </li>
  );
};

export default CatalogItem;
