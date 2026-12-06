import type { StandardSchemaV1 } from "@canonical/router-core";
import type { EntityListSearch } from "./types.js";

const readCursor = (value: unknown): string | undefined =>
  typeof value === "string" && value !== "" ? value : undefined;

/**
 * The list route's search: the page after or before a cursor. It never
 * rejects an address, since a shared link with a stale query should still
 * open the list: anything else is dropped, and `after` wins over `before`.
 */
const entityListSearch: StandardSchemaV1<unknown, EntityListSearch> = {
  "~standard": {
    version: 1,
    vendor: "prism",
    validate: (value: unknown) => {
      const record = (
        typeof value === "object" && value !== null ? value : {}
      ) as Record<string, unknown>;
      const after = readCursor(record.after);

      return {
        value: {
          after,
          before: after === undefined ? readCursor(record.before) : undefined,
        },
      };
    },
  },
};

export default entityListSearch;
