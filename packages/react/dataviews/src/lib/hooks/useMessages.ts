import type { DataViewsMessages } from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import { useMemo } from "react";
import { areRecordsEqual } from "../utils/index.js";
import type { UseMessagesProps, UseMessagesResult } from "./types.js";
import useStableValue from "./useStableValue.js";

/** What a root given no messages resolves: nothing over the English record. */
const NO_MESSAGES: Partial<DataViewsMessages> = Object.freeze({});

/**
 * The words a root speaks: the application's messages over the English
 * record, held at one identity while they say the same. An application that
 * writes its messages inline rebuilds the object on every render; while its
 * members are the same strings and the same functions, nothing that reads
 * the words renders again. A worded message written inline is a new function
 * each render, so it words the same but re-renders its readers.
 *
 * Held through the package's own answer to referential stability, so there
 * is one such comparison rather than two.
 */
export default function useMessages(
  ...[{ messages = NO_MESSAGES } = {}]: UseMessagesProps
): UseMessagesResult {
  const given = useStableValue(messages, areRecordsEqual);
  return useMemo(() => resolveMessages(given), [given]);
}
