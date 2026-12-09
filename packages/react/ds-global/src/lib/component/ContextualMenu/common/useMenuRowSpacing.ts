import { type RefObject, useEffect, useLayoutEffect } from "react";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;
const rowSelector =
  ":scope > .contextual-menu-item, :scope > .submenu-anchor > .contextual-menu-item";
const contentSizeProperty = "--_contextual-menu-content-size";

function readContentSize(row: HTMLDivElement): number {
  const style = getComputedStyle(row);
  return Math.max(
    0,
    parseFloat(style.blockSize) -
      parseFloat(style.paddingBlockStart) -
      parseFloat(style.paddingBlockEnd) -
      parseFloat(style.borderBlockStartWidth) -
      parseFloat(style.borderBlockEndWidth),
  );
}

/** Supply the natural row sizes to browsers without intrinsic CSS rounding. */
export default function useMenuRowSpacing(
  surfaceRef: RefObject<HTMLDivElement | null>,
  open: boolean,
  items: readonly unknown[] | undefined,
): void {
  useIsomorphicLayoutEffect(() => {
    const surface = surfaceRef.current;
    if (
      !surface ||
      !open ||
      !items?.length ||
      typeof ResizeObserver === "undefined" ||
      globalThis.CSS?.supports(
        "block-size",
        "calc-size(auto, round(up, size, 1px))",
      )
    ) {
      return;
    }

    const rows = surface.querySelectorAll<HTMLDivElement>(rowSelector);
    const pending = new Map<HTMLDivElement, number>();
    const applySizes = () => {
      for (const [row, size] of pending) {
        row.style.setProperty(contentSizeProperty, `${size}px`);
      }
      pending.clear();
    };

    // Keep the last layout through the close transition. On open, clear the
    // previous measurements and read all rows before writing new padding.
    for (const row of rows) row.style.removeProperty(contentSizeProperty);
    for (const row of rows) {
      const size = readContentSize(row);
      if (Number.isFinite(size)) pending.set(row, size);
    }
    applySizes();

    let frame: number | undefined;
    const observer = new ResizeObserver((entries) => {
      for (const { target, contentBoxSize } of entries) {
        const size = contentBoxSize?.[0]?.blockSize;
        if (size !== undefined) pending.set(target as HTMLDivElement, size);
      }
      if (frame !== undefined || pending.size === 0) return;

      // Fitment also observes the popup. Write after observer delivery so a
      // padding change can resize that ancestor without deferring its entry.
      frame = requestAnimationFrame(() => {
        frame = undefined;
        applySizes();
      });
    });
    for (const row of rows) observer.observe(row);
    return () => {
      observer.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [items, open, surfaceRef]);
}
