/** The gallery chooses placement, each work keeps its dimensions. */
export type GalleryLayout = "pairs" | "wall" | "study";

export interface GalleryProps {
  /** Compare neighbours, scan a wall, or study one work per row. */
  layout: GalleryLayout;
}
