import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Plugin } from "vite";

const iconNames: ReadonlySet<string> = new Set([
  "applications.svg",
  "book.svg",
  "checkmark.svg",
  "chevron-down.svg",
  "close.svg",
  "code.svg",
  "collapse-side-nav.svg",
  "error.svg",
  "expand-side-nav.svg",
  "file.svg",
  "folder.svg",
  "home.svg",
  "information.svg",
  "map.svg",
  "search.svg",
  "user.svg",
  "warning.svg",
]);

/** Serve the DS assets referenced by the shell controls at their public URL. */
export function createIconsPlugin(): Plugin {
  const icons = join(
    dirname(
      createRequire(import.meta.url).resolve(
        "@canonical/ds-assets/package.json",
      ),
    ),
    "icons",
  );
  let ssr = false;

  return {
    name: "design-system-icons-at-root",
    configResolved(config) {
      ssr = Boolean(config.build.ssr);
    },
    configureServer(server) {
      server.middlewares.use("/icons", (request, response, next) => {
        const name = request.url?.split("?")[0].replace(/^\//, "") ?? "";
        if (!iconNames.has(name)) {
          next();
          return;
        }
        response.setHeader("Content-Type", "image/svg+xml");
        createReadStream(join(icons, name)).pipe(response);
      });
    },
    async generateBundle() {
      if (ssr) return;
      for (const name of iconNames) {
        this.emitFile({
          type: "asset",
          fileName: `icons/${name}`,
          source: await readFile(join(icons, name)),
        });
      }
    },
  };
}
