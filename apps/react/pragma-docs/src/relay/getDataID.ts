/**
 * The store's identity function: the graph's `uri`, never `id`.
 *
 * relay-compiler is told the identity field by `relay.config.json`'s
 * `schemaConfig.nodeInterfaceIdField`, but that only shapes selections; the
 * runtime's default reads `id`. Without this every record would normalise
 * to a path-based client id, so queries would not share records. The
 * embeddable values, which have no `uri`, get a client id, as they should.
 */
export default function getDataID(fieldValue: {
  readonly [key: string]: unknown;
}): string | undefined {
  return typeof fieldValue.uri === "string" ? fieldValue.uri : undefined;
}
