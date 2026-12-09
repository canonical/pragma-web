import { Link } from "@canonical/router-react";
import type React from "react";
import { graphql, useFragment } from "react-relay";
import type { CatalogItem_component$key } from "#relay/__generated__/CatalogItem_component.graphql.js";
import catalogItemFragmentNode from "#relay/__generated__/CatalogItem_component.graphql.js";
import previewImage from "./component-previews.webp";
import previewManifest from "./componentPreviews.json" with { type: "json" };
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
    tier {
      uri
      name
    }
  }
`;
void catalogItemFragmentSource;

const componentCssClassName = "ds catalog-item";
const previews: Readonly<Record<string, readonly number[] | undefined>> =
  previewManifest.placements;

/**
 * One catalog card: the component's name links to its entity page
 * (router-react `Link`, so hover-prefetch warms the store through the
 * route's `warmRouteQuery` hook), with a tier tag and a summary teaser.
 * The `params` round-trip is pinned to `resolveChipHref` by the D31 test
 * in `routeQueries.tests.ts` — cards and chips land on the same address.
 */
const CatalogItem = ({
  className,
  component,
}: CatalogItemProps): React.ReactElement => {
  const data = useFragment<CatalogItem_component$key>(
    catalogItemFragmentNode,
    component,
  );
  const placement = previews[data._meta.curie];
  const [column, row] = placement ?? [];
  if (placement && (column === undefined || row === undefined)) {
    throw new Error(`Invalid screenshot placement for ${data._meta.curie}`);
  }
  const title = data.name ?? data._meta.curie;

  return (
    <li
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {column !== undefined && row !== undefined ? (
        <div
          role="img"
          aria-label={`${title} component screenshot (light theme)`}
          className="catalog-item-preview"
          style={{
            backgroundImage: `url("${previewImage}")`,
            backgroundSize: `${previewManifest.columns * 100}% ${previewManifest.rows * 100}%`,
            backgroundPosition: `${(column / (previewManifest.columns - 1)) * 100}% ${(row / (previewManifest.rows - 1)) * 100}%`,
          }}
        />
      ) : (
        <div className="catalog-item-preview catalog-item-unavailable">
          Preview unavailable
        </div>
      )}
      <h3 className="catalog-item-name">
        <Link params={{ uri: data._meta.curie }} to="componentEntity">
          {title}
        </Link>
      </h3>
      <p className="catalog-item-tier">{data.tier?.name ?? "Untiered"}</p>
      {data.summary ? (
        <p className="catalog-item-summary">{data.summary}</p>
      ) : null}
    </li>
  );
};

export default CatalogItem;
