import { createReadStream, existsSync } from "node:fs";
import { cp, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Plugin, ResolvedConfig } from "vite";

/**
 * The design system's icons at `/icons`, in development and in the build.
 *
 * `Icon`, `Spinner` and the generated icon components draw their glyphs
 * inline and need no file. The stylesheets that draw an icon from CSS (a
 * checkbox mark, an accordion caret, a password toggle) still resolve
 * `/icons/<name>.svg#<name>` at runtime, from the site root. An unserved
 * icon renders as nothing at all — no error, no broken-image glyph — so the
 * files must be reachable in development and in the assembled app alike.
 * They live in `@canonical/ds-assets`; this plugin serves them from there
 * rather than copying them into the repository, so they can never drift
 * from the installed package version.
 *
 * The application's own icons (`CustomIcons` in `@canonical/ds-assets`) are
 * components built on `Icon` with inline paths. An SVG file the application
 * still needs at `/icons` lives in `public/icons/`, which Vite serves and
 * copies as usual: in development this plugin hands any name it does not
 * ship on to Vite, and in the build the two directories merge into one.
 */
const iconsDir = () =>
  join(
    dirname(
      // `require.resolve` rather than `import.meta.resolve`: Vite bundles this
      // file with the config, and under the Bun dev server the bundled config
      // cannot resolve `import.meta.resolve`, so every icon answered 404.
      createRequire(import.meta.url).resolve(
        "@canonical/ds-assets/package.json",
      ),
    ),
    "icons",
  );

/** One directory of SVGs, by exact name: no traversal, no directory listing. */
const ICON_NAME = /^[a-z0-9-]+\.svg$/;

export function dsIcons(): Plugin {
  let config: ResolvedConfig;

  return {
    name: "design-system-icons-at-root",
    configResolved(resolved) {
      config = resolved;
    },
    configureServer(server) {
      server.middlewares.use("/icons", (request, response, next) => {
        const name = (request.url ?? "").split("?")[0].replace(/^\//, "");
        if (!ICON_NAME.test(name)) {
          next();
          return;
        }
        const file = join(iconsDir(), name);
        if (!existsSync(file)) {
          // Not a built-in icon: an application icon in `public/icons/` is
          // handed on for Vite to serve. Anything else is a real 404, not the
          // SPA fallback: a missing icon should be visible in the network
          // tab, not silently resolve to HTML.
          if (
            config.publicDir &&
            existsSync(join(config.publicDir, "icons", name))
          ) {
            next();
            return;
          }
          response.statusCode = 404;
          response.end();
          return;
        }
        response.setHeader("Content-Type", "image/svg+xml");
        createReadStream(file).pipe(response);
      });
    },
    async writeBundle() {
      // The client build only: `build:server` (the SSR renderers) has no
      // static output to serve from. The dev/preview/production servers all
      // serve the client output directory, so the copy lands where every
      // one of them looks.
      if (config.command !== "build" || config.build.ssr) {
        return;
      }
      const target = join(config.build.outDir, "icons");
      await mkdir(target, { recursive: true });
      await cp(iconsDir(), target, { recursive: true });
    },
  };
}
