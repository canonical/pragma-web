import react from "@vitejs/plugin-react";
import browserslist from "browserslist";
import { browserslistToTargets } from "lightningcss";
import { defineConfig, loadEnv } from "vite";
import relay from "vite-plugin-relay-lite";
import { dsIcons } from "./vite-plugin-ds-icons.js";

// Import aliases (#lib, #i18n, #relay, #domains/<name>) are declared as Node
// subpath imports in package.json "imports", one per barrel, and resolved
// natively by Vite — no resolver plugin.
const PORT = Number(process.env.PORT) || undefined;

// `build:server` runs `vite build --mode server` to compile the two server
// steps that render, as named Rollup inputs — the build emits
// `dist/server/renderPage.js` (the HTML page) and
// `dist/server/renderSitemap.js` (the XML sitemap), which the preview server
// imports directly. Every other command
// (`dev`, `build:client`, `preview`) uses the default mode and the SPA client
// build (`--ssrManifest --outDir dist/client`).
export default defineConfig(({ command, mode }) => {
  // Without an endpoint the build runs every query against the mock catalog:
  // fine in development, a mistake to ship, so say so on every build.
  if (
    command === "build" &&
    !loadEnv(mode, process.cwd(), "VITE_").VITE_GRAPHQL_URL
  ) {
    console.warn(
      "VITE_GRAPHQL_URL is not set: this build serves the mock catalog, not a GraphQL endpoint.",
    );
  }

  return {
    // Relay's `graphql\`...\`` tags must be rewritten into imports of the
    // compiler-generated artifacts. `@vitejs/plugin-react` v6 is OXC-based (no
    // Babel), so the classic `babel-plugin-relay` route would need the
    // `@rolldown/plugin-babel` escape hatch; `vite-plugin-relay-lite` does the
    // same rewrite with its own parser and no Babel, and works on Vite 8 /
    // rolldown despite its peer range stopping at Vite 7 (bun installs it with
    // only a peer-version warning). `codegen: false` because the compiler runs
    // as its own visible step: the `pre` scripts and `relay:watch` in `dev*`.
    // dsIcons() serves the @canonical/ds-assets icons at /icons in dev and
    // copies them into the client build output — design-system components
    // fetch glyphs at runtime from `/icons/<name>.svg#<name>`, and an
    // unserved icon renders empty with no error.
    plugins: [dsIcons(), relay({ codegen: false }), react()],
    // Honour the PORT env var for `dev` (SPA) and `preview` so all server scripts
    // — including the SSR ones, which already read PORT — respond to it uniformly.
    server: { port: PORT },
    preview: { port: PORT },
    // CSS delivery is the app's job, not the libraries': @canonical/* packages
    // deliberately ship modern, uncompiled per-component CSS and take no stance
    // on browser support. Lightning CSS (already bundled with Vite 8) compiles
    // that CSS down to this app's declared browser floor — the browserslist
    // query in .browserslistrc, which is the one knob to turn when support
    // requirements change. Not everything can be downleveled: math functions
    // like `mod()` (used by the typography baseline grid) have no polyfillable
    // form, so that feature's effective Chromium ≥ 125 floor is unchanged.
    css: {
      transformer: "lightningcss",
      lightningcss: { targets: browserslistToTargets(browserslist()) },
    },
    build: {
      // Minify CSS with Lightning CSS too (instead of the esbuild default), so
      // a single tool owns both downleveling and minification — in the client
      // build and the server build alike.
      cssMinify: "lightningcss",
      ...(mode === "server"
        ? {
            ssr: true,
            outDir: "dist/server",
            rollupOptions: {
              input: {
                renderPage: "src/server/renderPage.tsx",
                renderSitemap: "src/sitemap/renderSitemap.ts",
              },
            },
          }
        : undefined),
    },
    ssr: {
      // Bundle @canonical/* for SSR rather than externalising them, for two
      // reasons: (1) some packages declare only a "module" entry (no
      // "main"/"exports"), which Vite's SSR (Node-style) resolver ignores —
      // externalising them fails with ERR_RESOLVE_PACKAGE_ENTRY_FAIL; (2) their
      // built output imports CSS as a side effect (e.g. `import "./x.css"`),
      // which Node cannot load (ERR_UNKNOWN_FILE_EXTENSION) but Vite's SSR
      // transform no-ops. The regex covers the whole scope so any current or
      // future @canonical dependency is handled.
      //
      // The Relay packages (react-relay, relay-runtime, graphql) stay
      // externalised like react itself. Two packaging defects stood in the way
      // and are fixed via `patchedDependencies` (app-local
      // patches/ for a standalone app; the workspace root's patches/ when the
      // app lives inside a bun workspace): react-relay's CJS exports are member
      // expressions cjs-module-lexer cannot detect (breaking named imports
      // under Node SSR and Vite's dev module runner), and relay-runtime lacks
      // runtime bindings for type-only names its compiler artifacts import as
      // values (ConcreteRequest, ReaderFragment, FragmentRefs).
      noExternal: [/^@canonical\//],
    },
  };
});
