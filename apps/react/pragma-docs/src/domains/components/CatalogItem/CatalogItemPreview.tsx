import type React from "react";
import previewImage from "./component-previews.webp";
import previewImageDark from "./component-previews-dark.webp";
import previewManifest from "./componentPreviews.json" with { type: "json" };
import previewManifestDark from "./componentPreviewsDark.json" with {
  type: "json",
};

type Placement = readonly [column: number, row: number];

interface Atlas {
  readonly image: string;
  readonly columns: number;
  readonly rows: number;
  readonly placements: Readonly<Record<string, readonly number[] | undefined>>;
}

const LIGHT_ATLAS: Atlas = { image: previewImage, ...previewManifest };
const DARK_ATLAS: Atlas = { image: previewImageDark, ...previewManifestDark };

const findPlacement = (atlas: Atlas, curie: string): Placement | undefined => {
  const placement = atlas.placements[curie];
  if (!placement) return undefined;
  const [column, row] = placement;
  if (column === undefined || row === undefined) {
    throw new Error(`Invalid screenshot placement for ${curie}`);
  }
  return [column, row];
};

const tileStyle = (
  atlas: Atlas,
  [column, row]: Placement,
): React.CSSProperties => ({
  backgroundImage: `url("${atlas.image}")`,
  backgroundSize: `${atlas.columns * 100}% ${atlas.rows * 100}%`,
  backgroundPosition: `${(column / (atlas.columns - 1)) * 100}% ${(row / (atlas.rows - 1)) * 100}%`,
});

const Unavailable = ({
  theme,
}: {
  theme?: "light" | "dark";
}): React.ReactElement => (
  <div
    className={[
      "catalog-item-preview",
      "catalog-item-unavailable",
      theme && `catalog-item-preview-${theme}`,
    ]
      .filter(Boolean)
      .join(" ")}
  >
    Preview unavailable
  </div>
);

/**
 * An entry's screenshot, one tile per theme. Both tiles are in the markup
 * and CSS shows the one matching the theme class on `<html>` (or the system
 * preference before it is set), so the server and client render the same
 * thing; the hidden tile is `display: none` and out of the accessibility
 * tree, so the label never names a theme that is not on screen. A theme
 * without a capture shows "Preview unavailable", never the other theme's.
 */
const CatalogItemPreview = ({
  curie,
  title,
}: {
  readonly curie: string;
  readonly title: string;
}): React.ReactElement => {
  const light = findPlacement(LIGHT_ATLAS, curie);
  const dark = findPlacement(DARK_ATLAS, curie);
  if (!light && !dark) return <Unavailable />;
  const label = `${title} component screenshot`;
  return (
    <>
      {light ? (
        <div
          aria-label={label}
          className="catalog-item-preview catalog-item-preview-light"
          role="img"
          style={tileStyle(LIGHT_ATLAS, light)}
        />
      ) : (
        <Unavailable theme="light" />
      )}
      {dark ? (
        <div
          aria-label={label}
          className="catalog-item-preview catalog-item-preview-dark"
          role="img"
          style={tileStyle(DARK_ATLAS, dark)}
        />
      ) : (
        <Unavailable theme="dark" />
      )}
    </>
  );
};

export default CatalogItemPreview;
