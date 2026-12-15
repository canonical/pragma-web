// A single classic script also works when the reader opens a desk from disk.

import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "vite";

copyFileSync("src/styles/desk.css", "dist/desk.css");
await build({
  configFile: false,
  publicDir: false,
  build: {
    lib: {
      entry: "src/index.ts",
      name: "PragmaDesk",
      formats: ["iife"],
      fileName: () => "desk.js",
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
