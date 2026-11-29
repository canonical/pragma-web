/**
 * The package `build`: `build:client` in the mode `PRAGMA_DOCS_BUILD_MODE`
 * names, else `production`, unless the arguments name their own `--mode`.
 *
 * The mode reaches Vite on its command line, so the config callback sees it
 * (`server` selects the SSR build there) and no other Vite invocation reads
 * the variable. It is a script rather than `--mode
 * "${PRAGMA_DOCS_BUILD_MODE:-production}"` because Bun runs package scripts
 * in its own shell on Windows, which does not expand that default. Like
 * `withGraph.ts`, it lives in `src/server/` so the type check and Biome cover
 * it.
 *
 * @note Impure — reads the environment, spawns a process, and exits.
 */
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const namesMode = args.some(
  (arg) => arg === "--mode" || arg === "-m" || arg.startsWith("--mode="),
);
const mode = process.env.PRAGMA_DOCS_BUILD_MODE || "production";

const result = spawnSync(
  process.execPath,
  ["run", "build:client", ...(namesMode ? [] : ["--mode", mode]), ...args],
  { stdio: "inherit" },
);
if (result.error) throw result.error;
process.exit(result.status ?? 1);
