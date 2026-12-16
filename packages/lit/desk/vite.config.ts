import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

const pkg = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
);
const entry = Object.fromEntries(
  Object.keys(pkg.exports)
    .filter((key) => !key.endsWith(".css"))
    .map((key) => {
      const name = key === "." ? "index" : key.slice(2);
      return [
        name,
        name === "index"
          ? "src/index.ts"
          : name === "page"
            ? "src/utilities/page.ts"
            : `src/lib/${name}/index.ts`,
      ];
    }),
);
export default defineConfig({
  build: {
    lib: { entry, formats: ["es"] },
    outDir: "dist/esm",
    minify: false,
    rollupOptions: {
      external: [/^lit($|\/)/, /^@canonical\/motion-control(\/dom)?$/],
      output: { entryFileNames: "[name].js" },
    },
  },
});
