/**
 * Writes the schema the engine's Relay fragments and queries compile against,
 * to `.relay/schema.graphql`, a build output that is never committed: the
 * contract's SDL with the slots and the search field of `src/testing/schema/`
 * merged into it.
 *
 * The extensions are merged here rather than handed to relay-compiler because
 * relay-compiler reads any `extend type` as a client schema extension: it
 * would compile `slots` and `search` as client fields and never send them to
 * the server. Printing the extended schema puts them inside their types,
 * where relay-compiler reads them as server fields.
 *
 * Executed, never imported.
 *
 * @note Impure: reads the contract and the extensions from disk and writes
 *   the merged schema.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSchema, extendSchema, parse, printSchema } from "graphql";

const require = createRequire(import.meta.url);

const read = (path: string): string => readFileSync(path, "utf8");

const contract = read(
  require.resolve("@canonical/prism-contract/schema/contract.graphql"),
);
const extensions = ["slots.graphql", "search.graphql"].map((name) =>
  read(
    fileURLToPath(new URL(`../src/testing/schema/${name}`, import.meta.url)),
  ),
);
const target = fileURLToPath(
  new URL("../.relay/schema.graphql", import.meta.url),
);

const schema = extendSchema(
  buildSchema(contract),
  parse(extensions.join("\n")),
);

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${printSchema(schema)}\n`);
