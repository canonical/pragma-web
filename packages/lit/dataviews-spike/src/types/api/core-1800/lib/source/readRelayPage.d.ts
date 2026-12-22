import { type SourcePage } from "../result/index.js";
import type { RelayConnection } from "./types.js";
/** One connection read as a page and the cursor it ends at, or why not. */
type RelayPageReading<TRow extends object> = {
    readonly status: "read";
    readonly page: SourcePage<TRow>;
    readonly endCursor: string | null;
} | {
    readonly status: "failed";
    readonly reason: string;
};
/**
 * Read one Relay connection as a page. A connection with no `totalCount`
 * counts nothing rather than counting zero; one missing its edges, a
 * record or its page info fails rather than delivering a shorter page.
 */
export default function readRelayPage<TRow extends object>(connection: RelayConnection<TRow> | null | undefined): RelayPageReading<TRow>;
export {};
