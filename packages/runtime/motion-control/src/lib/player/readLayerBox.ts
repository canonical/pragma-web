/** Where the layer the symbols are drawn in stands on the page, and how much the page has scaled it. */
export interface LayerBox {
  /** The layer's left edge on the page, in the page's pixels. */
  left: number;
  /** The layer's top edge on the page, in the page's pixels. */
  top: number;
  /** The layer's width in its own pixels, the ones a symbol is placed in. */
  width: number;
  /** The layer's height in its own pixels. */
  height: number;
  /** How many of the page's pixels one of the layer's own takes: more than 1 when a transform enlarges it. */
  scale: number;
}

/**
 * Measures the layer the symbols are drawn in, so that a place on the page can be turned into a place in the
 * layer even when something round the figure scales it, as a slide does.
 *
 * @param layer - The layer laid over the screen.
 * @returns Where it stands on the page, its size in its own pixels, and its scale. A layer that has no size of
 * its own yet is taken as unscaled.
 */
export default function readLayerBox(layer: HTMLElement): LayerBox {
  const box = layer.getBoundingClientRect();
  const scale = layer.offsetWidth > 0 ? box.width / layer.offsetWidth : 1;
  return {
    left: box.left,
    top: box.top,
    width: box.width / scale,
    height: box.height / scale,
    scale,
  };
}
