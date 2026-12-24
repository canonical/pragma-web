import {
  type FocusListener,
  type WatchFocusOptions,
  watchFocus,
} from "@canonical/dataviews-core/focus";
import type { Attachment } from "svelte/attachments";

/**
 * Tell a machine which control of a part has the focus, and when focus
 * leaves the part, for as long as the part is on the page.
 *
 * @param getListener - Reads the machine: another provider brings another.
 * @param options - Which moment the machine needs, as `watchFocus` takes it.
 * @returns The attachment of the element the part's controls are drawn in.
 */
export default function reportFocus(
  getListener: () => FocusListener,
  options?: WatchFocusOptions,
): Attachment<HTMLElement> {
  return (part) => watchFocus(part, getListener(), options);
}
