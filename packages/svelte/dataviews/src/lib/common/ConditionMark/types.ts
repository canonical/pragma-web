/** What a clause's operator asserts about a record. */
export type Condition =
  "inclusion" | "exclusion" | "match" | "range" | "presence";
