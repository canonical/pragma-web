/**
 * Keep a frame in step with the two pages it joins, for as long as it shows
 * the one it holds now: its document takes the class of this page's root, so
 * a colour scheme chosen in the toolbar reaches it, and the frame takes the
 * size of its document, so nothing a reader opens there is cut off. Content
 * wider than the frame's place widens the frame, not what is laid out in it,
 * so this page scrolls to it as if it stood here. Story-only.
 *
 * @param frame - The frame, whose document is whole.
 * @note Impure: writes the frame's size and its document's class and width.
 */
export default function keepFrameInStep(frame: HTMLIFrameElement): void {
  const page = frame.contentDocument;
  const place = frame.parentElement;
  if (page === null || place === null) {
    return;
  }
  const own = document.documentElement;
  const root = page.documentElement;
  let placeWidth: number | undefined;

  const resize = (): void => {
    if (place.clientWidth !== placeWidth) {
      placeWidth = place.clientWidth;
      frame.style.inlineSize = "100%";
      page.body.style.inlineSize = `${frame.clientWidth}px`;
    }
    if (root.scrollWidth > frame.clientWidth) {
      frame.style.inlineSize = `${root.scrollWidth}px`;
    }
    frame.style.blockSize = `${Math.ceil(root.getBoundingClientRect().height)}px`;
  };

  const update = (): void => {
    // Another page came to the frame, or the frame went with its story.
    if (!frame.isConnected || frame.contentDocument !== page) {
      sizes.disconnect();
      classes.disconnect();
      return;
    }
    root.className = own.className;
    resize();
  };
  // Sized in the next drawing: a size written while sizes are reported would
  // be reported again in the same one, which browsers refuse as a loop.
  const sizes = new ResizeObserver(() => requestAnimationFrame(update));
  const classes = new MutationObserver(update);

  update();
  sizes.observe(place);
  sizes.observe(root);
  classes.observe(own, { attributeFilter: ["class"] });
}
