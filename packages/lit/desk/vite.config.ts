import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

const pkg = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
);
const entry = Object.fromEntries(
  Object.keys(pkg.exports)
    .filter((key) => !key.endsWith(".js"))
    .map((key) => {
      const name = key === "." ? "index" : key.slice(2);
      return [
        name,
        name === "index" ? "src/index.ts" : `src/lib/${name}/index.ts`,
      ];
    }),
);
export default defineConfig({
  build: {
    // Keep light-dark() native in styles adopted into shadow roots.
    cssTarget: "esnext",
    lib: { entry, formats: ["es"] },
    outDir: "dist/esm",
    minify: false,
    rollupOptions: {
      external: [
        /^lit($|\/)/,
        /^@canonical\/motion-control(\/dom)?$/,
        /^highlight\.js\//,
        /^yaml$/,
      ],
      output: { entryFileNames: "[name].js" },
    },
  },
});
