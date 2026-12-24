/**
 * Keep the page behind an open sheet from scrolling, with its scrollbar's
 * room kept, so the bar's width, and its narrow form, hold. A stylesheet
 * rule that starts from the page's root reaches no sheet inside a shadow
 * root, so the root's own style is set, and put back as the lock is released.
 *
 * @param page - The document whose root is locked.
 * @returns What releases the lock, once.
 * @note Impure: writes the root element's inline style.
 */
export default function lockPageScroll(page: Document): () => void {
  const { style } = page.documentElement;
  const before = {
    overflow: style.overflow,
    scrollbarGutter: style.scrollbarGutter,
  };
  style.overflow = "hidden";
  style.scrollbarGutter = "stable";
  let released = false;
  return () => {
    if (released) return;
    released = true;
    style.overflow = before.overflow;
    style.scrollbarGutter = before.scrollbarGutter;
  };
}
