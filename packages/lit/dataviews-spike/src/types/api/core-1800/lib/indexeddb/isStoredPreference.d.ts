import type { StoredPreference } from "./types.js";
/**
 * Whether a stored record is a preference this store can read. Storage is
 * an external boundary — another client, a newer version of this store or
 * a hand-edited database may have written it — so a record is checked
 * before it is read, never cast. One that fails reads as absent: a pin
 * that is not one leaves the view unpinned, a presentation entry that is
 * not one leaves its key unset, and neither is misread as a value.
 */
export default function isStoredPreference(record: unknown): record is StoredPreference;
