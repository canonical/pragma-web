/**
 * What the stories stand in. Each decorator answers with the frame Storybook
 * draws around the story.
 */

import Frame from "./Frame.svelte";

/** A frame with one class or style. */
const frame =
  (props: { class?: string; style?: string; dir?: "rtl" }) => () => ({
    Component: Frame,
    props,
  });

/**
 * The `.app` scope, which the table and its bars assume: primary text there
 * takes the application sizes, and the density channel its application
 * values.
 */
export const withAppScope = frame({ class: "app" });

/** Text that runs right to left. */
export const withRightToLeft = frame({ dir: "rtl" });

/** A frame of the given width, as a layout would be. */
export const withFrame = (maxWidth: string) =>
  frame({ style: `max-width: ${maxWidth}` });

/** A one-track grid of the given width, as a page layout's column would be. */
export const withGridTrack = (width: string) =>
  frame({
    style: `display: grid; grid-template-columns: 1fr; width: ${width}`,
  });

/** A column flex box of the given height, as a full-height panel would be. */
export const withFlexColumn = (height: string) =>
  frame({
    style: `display: flex; flex-direction: column; height: ${height}`,
  });

/** A frame that scrolls past the given height, as a panel's body would. */
export const withScrollingFrame = (height: string) =>
  frame({ style: `max-height: ${height}; overflow: auto` });
