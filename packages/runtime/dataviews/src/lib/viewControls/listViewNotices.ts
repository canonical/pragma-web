import type { DataViewsMessages } from "../messages/index.js";
import type { ViewsState } from "../views/index.js";

/**
 * What the saved views say beside their commands: that they are being read,
 * or why they cannot be, how many are unreadable, and why the arrangement is
 * not being saved.
 *
 * @param state - The views, as their session holds them.
 * @param presentationReason - Why the arrangement is not saved, or null.
 * @param messages - The root's words.
 * @returns The notices, in order.
 */
export default function listViewNotices(
  { listing, unreadable }: ViewsState,
  presentationReason: string | null,
  messages: DataViewsMessages,
): readonly string[] {
  const notices: string[] = [];
  if (listing.status === "pending") notices.push(messages.viewsPending);
  if (listing.status === "failed") {
    notices.push(messages.viewsUnavailable(listing.reason));
  }
  if (unreadable.length > 0) {
    notices.push(messages.viewsUnreadable(unreadable.length));
  }
  if (presentationReason !== null) {
    notices.push(messages.presentationUnsaved(presentationReason));
  }
  return notices;
}
