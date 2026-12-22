/**
 * Gzipped sizes of the built binding: each name alone, then all of them, with
 * and without what an application already carries (Svelte, the core, the
 * component libraries).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gzipSync } from "node:zlib";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { build } from "vite";

const entry = new URL("../.build-cache/measure.ts", import.meta.url).pathname;
const lib = new URL("../src/lib/index.ts", import.meta.url).pathname;
const shared = [/^svelte(\/|$)/, /^@canonical\//, /^esm-env/];

const measure = async (
  names: string,
  external: readonly RegExp[],
  from = lib,
): Promise<string> => {
  mkdirSync(dirname(entry), { recursive: true });
  writeFileSync(entry, `export ${names} from ${JSON.stringify(from)};\n`);
  const result = await build({
    configFile: false,
    logLevel: "silent",
    plugins: [svelte({ configFile: false })],
    build: {
      write: false,
      minify: true,
      lib: { entry, formats: ["es"], fileName: "out" },
      rolldownOptions: { external: [...external] },
    },
  });
  const outputs = Array.isArray(result) ? result : [result];
  const code = outputs
    .flatMap((each) => ("output" in each ? each.output : []))
    .map((file) => (file.type === "chunk" ? file.code : ""))
    .join("");
  return `${(gzipSync(code).length / 1000).toFixed(2)} kB`;
};

console.log("binding alone        ", await measure("*", shared));
for (const name of [
  "useDataViewsValue",
  "getDataViews",
  "createColumns",
  "DataViews",
  "DataViewsTable",
  "DataViewsFilters",
  "DataViewsPagination",
]) {
  console.log(name.padEnd(21), await measure(`{ ${name} }`, shared));
}
console.log(
  "with the core        ",
  await measure("*", [/^svelte(\/|$)/, /^@canonical\/svelte/, /^esm-env/]),
);
console.log("with everything      ", await measure("*", []));
console.log(
  "svelte-ds-global-form: CheckboxInput",
  await measure(
    "{ CheckboxInput }",
    [/^svelte(\/|$)/, /^esm-env/],
    "@canonical/svelte-ds-global-form",
  ),
);
console.log(
  "svelte-ds-global-form: Field        ",
  await measure(
    "{ Field }",
    [/^svelte(\/|$)/, /^esm-env/],
    "@canonical/svelte-ds-global-form",
  ),
);
