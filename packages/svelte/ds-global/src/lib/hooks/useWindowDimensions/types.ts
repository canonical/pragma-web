/** Options of `useWindowDimensions`: the debounce delays and the callbacks. */
export interface UseWindowDimensionProps {
  /** Delay in milliseconds before the resize event is triggered */
  resizeDelay?: number;
  /** Delay in milliseconds before the scroll event is triggered */
  scrollDelay?: number;
  /** Callback to be called when the window is resized */
  onResize?: (dimensions: UseWindowDimensionsResult) => void;
  /** Callback to be called when the window is scrolled */
  onScroll?: (dimensions: UseWindowDimensionsResult) => void;
}

/** What `useWindowDimensions` returns: the window size and scroll position. */
export interface UseWindowDimensionsResult {
  /** The width of the window */
  readonly windowWidth: number;
  /** The height of the window */
  readonly windowHeight: number;
  /** The horizontal scroll position */
  readonly scrollWidth: number;
  /** The vertical scroll position */
  readonly scrollHeight: number;
}
