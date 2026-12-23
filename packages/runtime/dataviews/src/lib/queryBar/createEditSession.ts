import {
  type QueryBarSession,
  type QueryBarSessionAction,
  reduceSession,
} from "../clauses/index.js";
import { CLOSED_LIST, IDLE_SESSION } from "./constants.js";
import isSameClause from "./isSameClause.js";
import type { EditSession, FocusWish, ListFocus } from "./types.js";

/** Whether two sessions hold one open entry: its clause, part and place. */
const isSameEntry = (a: QueryBarSession, b: QueryBarSession): boolean =>
  a.draft !== null &&
  b.draft !== null &&
  a.activeItem === b.activeItem &&
  a.part === b.part &&
  isSameClause(a.draft, b.draft);

/**
 * Create the bar's edit under way: the session as `reduceSession` moves it,
 * the list that hangs under its entry, the focus each move asks for, and
 * whether the bar is narrow.
 *
 * @note Impure: holds the session, the list, the wish for focus and the width.
 *
 * @returns The edit session.
 */
export default function createEditSession(): EditSession {
  let session: QueryBarSession = IDLE_SESSION;
  let list: ListFocus = CLOSED_LIST;
  let wish: FocusWish | null = null;
  let isTouched = false;
  let isSearchOnly = false;

  /** What a move asks focus for, from the session it left. */
  const followMove = (
    before: QueryBarSession,
    action: QueryBarSessionAction,
  ): void => {
    const toItem: FocusWish = { kind: "item", item: session.activeItem };
    if (action.type === "edit") {
      const isMoved =
        before.activeItem !== session.activeItem ||
        before.part !== session.part;
      if (isMoved) list = CLOSED_LIST;
      // The entry already open stays where it is, and focus with the press.
      if (!isSameEntry(before, session)) wish = toItem;
    }
    if (action.type === "close") {
      if (before.draft !== null) list = CLOSED_LIST;
      wish =
        session.focus === null ? toItem : { kind: "part", ...session.focus };
    }
    if (action.type === "moveStop") {
      if (list.at === "edit" && session.draft === null) list = CLOSED_LIST;
      wish = toItem;
    }
  };

  return {
    read: () => session,
    readOpen: () => {
      const { draft, part, typed, invalid } = session;
      return draft === null || part === null
        ? null
        : { draft, part, typed, invalid };
    },
    readList: () => list,
    readWish: () => wish,
    dispatch: (action) => {
      const before = session;
      session = reduceSession(session, action);
      if (action.type === "typeText") isTouched = true;
      followMove(before, action);
    },
    moveList: (next) => {
      list = { ...list, ...next };
    },
    closeList: () => {
      list = CLOSED_LIST;
    },
    wish: (next) => {
      wish = next;
    },
    settleFocus: () => {
      wish = null;
      session = reduceSession(session, { type: "focused" });
    },
    isTouched: () => isTouched,
    isSearchOnly: () => isSearchOnly,
    setSearchOnly: (next) => {
      isSearchOnly = next;
    },
  };
}
