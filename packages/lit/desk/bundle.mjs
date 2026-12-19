// A single classic script also works when the reader opens a desk from disk.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "vite";

// Keep light-dark() native in styles adopted into shadow roots.
const cssTarget = "esnext";
const snippet = new URL("src/lib/CodeSnippet/", import.meta.url);
const languages = Array.from(
  readFileSync(new URL("languages.ts", snippet), "utf8").matchAll(
    /languages\/(\w+)"/g,
  ),
  (match) => match[1],
);

for (const [entry, filename] of [
  ["src/reading.ts", "reading.js"],
  ["src/index.ts", "desk.js"],
])
  await build({
    configFile: false,
    publicDir: false,
    // Grammars stay out of the bundle. Each one is a script it adds on demand.
    define: { DESK_LANGUAGES: JSON.stringify(languages) },
    resolve: {
      alias: [
        {
          find: /^\.\/languages\.js$/,
          replacement: fileURLToPath(new URL("languages.classic.ts", snippet)),
        },
      ],
    },
    build: {
      cssTarget,
      lib: {
        entry,
        name: "PragmaDesk",
        formats: ["iife"],
        fileName: () => filename,
      },
      emptyOutDir: false,
    },
  });
for (const language of languages)
  await build({
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    build: {
      lib: {
        entry: fileURLToPath(
          import.meta.resolve("highlight.js/lib/languages/" + language),
        ),
        name: "PragmaDeskLanguages." + language,
        formats: ["iife"],
        fileName: () => "languages/" + language + ".js",
      },
      emptyOutDir: false,
    },
  });
writeFileSync(
  "dist/NOTICE.txt",
  [
    "@canonical/lit-desk and @canonical/motion-control · Canonical Ltd · LGPL-3.0\nhttps://github.com/canonical/pragma-web",
    readFileSync(new URL("../../../LICENSE", import.meta.url), "utf8"),
    "Lit, lit-element, lit-html and reactive-element",
    readFileSync("node_modules/lit/LICENSE", "utf8"),
    "highlight.js",
    readFileSync("node_modules/highlight.js/LICENSE", "utf8"),
  ].join("\n\n"),
);
