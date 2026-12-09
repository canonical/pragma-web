/**
 * The trimmed catalog capture as a COMPLETE catalog: `catalogRecords` with
 * both page-info records saying there is no next page. The list reads every
 * page before it shows a filter, so tests of the settled catalog start from
 * this; `catalogRecords` itself stays verbatim (hasNextPage: true) for the
 * tests of the read-every-page path.
 */

import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import catalogRecords from "./catalogRecords.js";

const PAGE_INFO_IDS = [
  "client:root:__CatalogList_components_connection:pageInfo",
  "client:root:components(first:100):pageInfo",
] as const;

/** `records` with one component's summary replaced (record id = its uri). */
export const withSummary = (
  records: RecordMap,
  uri: string,
  summary: string,
): RecordMap => {
  const record = records[uri];
  if (!record) throw new Error(`No record ${uri} in the fixture`);
  return { ...records, [uri]: { ...record, summary } } as RecordMap;
};

const source = catalogRecords as unknown as RecordMap;

const completeCatalogRecords = Object.fromEntries(
  Object.entries(source).map(([id, record]) => [
    id,
    (PAGE_INFO_IDS as readonly string[]).includes(id)
      ? { ...record, hasNextPage: false }
      : record,
  ]),
) as RecordMap;

export default completeCatalogRecords;
