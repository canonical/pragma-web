import type { DataViewsMessages } from "../messages/index.js";
import type { ViewsState } from "../views/index.js";
import type { ViewAction } from "./types.js";

/**
 * The saved views' buttons, and which of them do something: none while a
 * command is in flight, those of a view only with one open, and those that
 * need its name checked only once the views are listed. A save that found the
 * view changed elsewhere offers to overwrite it, or to discard the changes.
 *
 * @param state - The views, as their session holds them.
 * @param messages - The root's words.
 * @param isRetryable - Whether what failed can be tried again.
 * @returns The buttons, in order.
 */
export default function listViewActions(
  { listing, current, modified, command }: ViewsState,
  messages: DataViewsMessages,
  isRetryable: boolean,
): readonly ViewAction[] {
  const isPending = command?.status === "pending";
  const isListed = listing.status === "ready";
  const isClosed = current === null;
  const isConflicted =
    command?.status === "settled" &&
    command.command === "save" &&
    command.outcome.status === "conflict";
  const isSettled = isPending || isClosed || !modified;
  return [
    {
      id: "save",
      label: isConflicted ? messages.overwriteView : messages.saveView,
      disabled: isSettled,
      opensDialog: false,
    },
    {
      id: "revert",
      label: isConflicted ? messages.discardViewChanges : messages.revertView,
      disabled: isSettled,
      opensDialog: false,
    },
    {
      id: "save-as",
      label: messages.saveViewAs,
      disabled: isPending || !isListed,
      opensDialog: true,
    },
    {
      id: "rename",
      label: messages.renameView,
      disabled: isPending || isClosed || !isListed,
      opensDialog: true,
    },
    {
      id: "remove",
      label: messages.deleteView,
      disabled: isPending || isClosed,
      opensDialog: true,
    },
    ...(isRetryable
      ? [
          {
            id: "refresh",
            label: messages.refreshViews,
            disabled: false,
            opensDialog: false,
          } as const,
        ]
      : []),
  ];
}
