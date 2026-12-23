import type { Attachment } from "svelte/attachments";
import { listTabbable } from "../focus/findTabbable.js";

/**
 * Tell whether anything inside an element takes Tab, now and as it changes: a
 * table that scrolls is a tab stop of its own only while nothing in it is.
 */
export default function watchTabbable(
  tell: (hasTabbable: boolean) => void,
): Attachment<HTMLElement> {
  return (element) => {
    const measure = (): void => tell(listTabbable(element).length > 0);
    measure();
    const observer = new MutationObserver(measure);
    observer.observe(element, {
      childList: true,
      subtree: true,
      attributeFilter: ["tabindex", "disabled", "href", "hidden"],
    });
    return () => observer.disconnect();
  };
}
