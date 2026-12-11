/**
 * Writes the schema the engine's Relay fragments and queries compile against,
 * to `.relay/schema.graphql`, a build output that is never committed: the
 * contract's SDL, slots included, with the search field of
 * `src/testing/schema/` merged into it.
 *
 * The extension is merged here rather than handed to relay-compiler because
 * relay-compiler reads any `extend type` as a client schema extension: it
 * would compile `search` as a client field and never send it to the server.
 * Printing the extended schema puts it inside its type, where relay-compiler
 * reads it as a server field.
 *
 * Executed, never imported.
 *
 * @note Impure: reads the contract and the extension from disk and writes
 *   the merged schema.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readContractSdl } from "@canonical/prism-contract";
import { buildSchema, extendSchema, parse, printSchema } from "graphql";

const search = readFileSync(
  fileURLToPath(
    new URL("../src/testing/schema/search.graphql", import.meta.url),
  ),
  "utf8",
);
const target = fileURLToPath(
  new URL("../.relay/schema.graphql", import.meta.url),
);

const schema = extendSchema(buildSchema(readContractSdl()), parse(search));

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${printSchema(schema)}\n`);
