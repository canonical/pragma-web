// A single classic script also works when the reader opens a desk from disk.

import { readFileSync, writeFileSync } from "node:fs";
import { build } from "vite";

for (const [entry, filename] of [
  ["src/reading.ts", "reading.js"],
  ["src/index.ts", "desk.js"],
])
  await build({
    configFile: false,
    publicDir: false,
    build: {
      // Keep light-dark() native in styles adopted into shadow roots.
      cssTarget: "esnext",
      lib: {
        entry,
        name: "PragmaDesk",
        formats: ["iife"],
        fileName: () => filename,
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
  ].join("\n\n"),
);
