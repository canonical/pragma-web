/** Gzipped size of the binding, alone and with what it stands on. */
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const LIT = [/^lit($|\/)/, /^@lit/];
const CORE = [/^@canonical\/dataviews-core/];
const cases = {
  "binding alone": ["../src/lib/index.ts", [...LIT, ...CORE]],
  "binding and core": ["../src/lib/index.ts", LIT],
  "binding, core and Lit": ["../src/lib/index.ts", []],
  "the page's client, everything": ["../src/app/client.ts", []],
};
for (const [name, [input, external]] of Object.entries(cases)) {
  const result = await build({
    configFile: at("../vite.config.ts"),
    logLevel: "silent",
    build: {
      write: false,
      rollupOptions: {
        input: { entry: at(input) },
        external,
        preserveEntrySignatures: "strict",
        output: { entryFileNames: "[name].js" },
      },
    },
  });
  const code = [result]
    .flat()[0]
    .output.map((chunk) => chunk.code ?? "")
    .join("");
  console.log(
    `${name}: ${Buffer.byteLength(code)} B, ${gzipSync(code).length} B gzipped`,
  );
}
