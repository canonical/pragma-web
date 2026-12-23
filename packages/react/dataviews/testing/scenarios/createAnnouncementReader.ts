import { isInaccessible } from "@testing-library/dom";
import isDrawn from "./isDrawn.js";
import listRoots from "./listRoots.js";

/** The root's announcer, as long as it is a live region. */
const REGION =
  ".ds.data-views-announcer:is([aria-live=polite], [aria-live=assertive], [role=status])";

/** Whether a region reads text that changes in place, not only what is added. */
const readsText = (region: Element): boolean =>
  region.getAttribute("role") === "status" ||
  region.getAttribute("aria-atomic") === "true" ||
  /text|all/.test(region.getAttribute("aria-relevant") ?? "text");

/**
 * Create what reads a page's announcer as assistive technology hears it: each
 * reading gives the lines that came since the one before. A region is heard
 * once it stood at a reading, so words that arrive with it are not.
 *
 * @note Impure: remembers the regions and the lines of each reading.
 */
export default function createAnnouncementReader(
  container: HTMLElement,
): () => readonly string[] {
  const heard = new WeakMap<Element, string>();
  let standing: readonly Element[] = [];
  return () => {
    const regions = listRoots(container)
      .flatMap((root) => Array.from(root.querySelectorAll(REGION)))
      .filter((region) => isDrawn(region) && !isInaccessible(region));
    const said = regions.flatMap((region) => {
      const lines =
        region.children.length === 0 ? [region] : Array.from(region.children);
      const added = lines.filter((line) => {
        const before = heard.get(line);
        heard.set(line, line.textContent);
        return (
          line.textContent.trim() !== "" &&
          (before === undefined ||
            ((line === region || readsText(region)) &&
              before !== line.textContent))
        );
      });
      return standing.includes(region)
        ? added.map((line) => line.textContent)
        : [];
    });
    standing = regions;
    return said;
  };
}
