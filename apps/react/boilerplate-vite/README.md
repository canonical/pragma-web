# React Vite Boilerplate

A production-ready React application scaffold built on Canonical's shared design
system, router, and SSR packages. It ships server-side rendering on Bun by
default, or on Node with Express, route-based data loading, a component library wired to design tokens,
and Storybook — configured so the golden path works on first run.

This is the reference application behind `@canonical/summon`'s `application/react`
generator; a scaffolded app inherits this layout and these scripts.

## Quick start

You need [Bun](https://bun.sh) and Node.js (22.13 or later): the `dev*`
scripts recompile Relay's artifacts on change with `node --watch-path`, which
Bun's own `--watch` cannot do (it only follows the modules a script imports),
and the `:express` scripts run on Node.

```bash
bun install
bun run dev:bun      # SSR dev server with HMR, on http://localhost:5174
```

Edit anything under `src/` and the page hot-reloads. To check the production
build before shipping, run `bun run preview:bun` instead.

## Running the app

The server scripts form a **2×3 matrix** — two modes (development and preview)
across three targets (a client-only SPA, SSR on Bun, SSR on Node/Express).
Picking a cell is picking a column and a row:

|                  | `dev` — transform, HMR | `preview` — compiled, production-faithful |
| ---------------- | ---------------------- | ----------------------------------------- |
| **SPA** (no SSR) | `bun run dev`          | `bun run preview`                         |
| **SSR · Bun**    | `bun run dev:bun`      | `bun run preview:bun`                     |
| **SSR · Node**   | `bun run dev:express`  | `bun run preview:express`                 |

The naming is systematic: the bare name is the **SPA**, the `:bun` / `:express`
suffix selects the **SSR stack**, and the `dev` / `preview` prefix selects the
**mode**. **Bun is the default stack** — the quick start uses it. To serve on
Node instead, run the `:express` scripts: they run the same steps, so the
pages, statuses and redirects are the same; an application that keeps only
one stack deletes the other pair of server files and scripts.

Every server takes the site's own origin from `ORIGIN` (default
`http://localhost:<PORT>`). Set it to the public origin, `https://…` behind
TLS or a proxy, when deployed: the preference forms judge a same-origin
`Referer` and mark cookies `Secure` from it, never from the request's `Host`
or `X-Forwarded-*` headers, and the sitemap makes its URLs absolute with it. A
value that is not an absolute `http` or `https` URL stops the server at start.

**Before deploying, set `VITE_GRAPHQL_URL` at build time** to the GraphQL
endpoint. Without it the build serves the in-process mock catalog; the build
prints a warning, but nothing stops it.

Reach for `dev:*` while building — it is the fast inner loop — and for
`preview:*` when verifying that the production bundle behaves before a deploy.

One asymmetry to expect in the **SPA** cells: this app is the server-rendered
reference, so its `index.html` carries no `<title>` — a shell title would be
emitted ahead of the page's in the SSR cells and beat it (see
`@canonical/react-head`'s one-owner rule). The SPA cells serve that shell
directly, so the tab is untitled for the moment before React renders the page's
own title. A scaffolded client-only app does not have this: `summon` gives the
`--rendering spa` arm a shell title, because it has no server to compete with.

### Why two modes exist

The modes are deliberately different because development and production have
different priorities, and a single server cannot serve both well.

- **`dev*`** optimises for iteration speed. Vite serves the root `index.html`,
  transforms `/src/**` on the fly, and serves client assets and HMR through its
  own middleware — there is no build step, so changes appear immediately.
- **`preview*`** optimises for fidelity. `build:client` produces `dist/client`
  (hashed assets and a built `index.html`), `build:server` compiles the page and
  sitemap steps to `dist/server`, and `src/server/preview.bun.ts` (or
  `preview.express.ts`) serves the built client statically while
  server-rendering from the built shell — the same artifact that deploys.

### The server is a list of steps

Each server file is a `Bun.serve` whose `fetch` tries a short list of steps in
order; each answers the request or passes it on:

```ts
Bun.serve({
  port,
  async fetch(request) {
    return (
      (await handleAsset(request)) ??
      (await respondToPreferenceForm(request)) ??
      (await renderSitemap(request)) ??
      (await renderPage(request))
    );
  },
});
```

The Express servers run the same list inside one middleware, turning the Node
request into a Fetch `Request` with `toFetchRequest` and writing the answer back
with `sendFetchResponse` (both from `@canonical/react-ssr/server`).

`renderPage` (`src/server/renderPage.tsx`) is the same in every cell and on
both stacks, from source under Vite or compiled: it creates the request's Relay
environment and router, then runs the steps
[`@canonical/router-core`](../../../packages/runtime/router) provides —
`resolveRoute` (a redirect, or the document's status), `warmRoute` (run the
matched route's `warm` and wait for its data) — and streams the document with
`JSXRenderer`, embedding the router state and the Relay records the browser
hydrates from. Only the HTML shell source and the asset serving change between
modes, which keeps the dev experience fast without letting it drift from
production behaviour.

### Build scripts

- `bun run build` — the client bundle (alias for `build:client`).
- `bun run build:client` — `vite build --ssrManifest` → `dist/client`.
- `bun run build:server` — `vite build --mode server` → `dist/server`
  (`renderPage.js`, `renderSitemap.js`). Needed only for `preview:*`; the
  `preview:*` scripts run it.
- `bun run build:all` — the client bundle plus the static Storybook.
- `bun run relay` — `relay-compiler`, generating the artifacts in the
  `__generated__/` folder beside each `graphql` tag. They are not committed;
  each script that needs them runs this first, as a `pre` script
  (`prebuild:client`, `pretest`, `precheck:ts`, the Storybook ones).
- `bun run relay:watch` — the compiler again on every change under `src/` or
  to `schema.graphql`, through `node --watch-path` (no watchman). The `dev*`
  scripts run it beside the server as two named processes, `relay:watch` and
  `client` (or `server:bun`, `server:express`), after compiling once
  (`predev`) so the first request finds the artifacts.

## Testing

```bash
bun run test          # unit + component tests (Vitest, jsdom)
bun run test:coverage # the same, with a coverage report
bun run test:e2e      # boots all six matrix servers and asserts each serves
```

`src/client/entry.test.tsx` renders a page with the real server step, then
runs the real client entry against it: it fails when the server's HTML and the
first client render differ, or when the browser fetches what the server sent.

`test:e2e` is an end-to-end test *of the build*: it runs each of the six scripts
above — including the production builds that `preview:*` performs — and asserts
that every server returns a rendered document and serves its client assets with
the correct content type. It is slower than the unit suite by design and is kept
out of the default `test` run.

## Project structure

```
src/
├── client/
│   ├── entry.tsx         Client entry: initial data, environment, router, hydrate
│   └── readInitialData.ts The data the server embedded, or the page's own
├── server/
│   ├── renderPage.tsx    Renders a page: resolve, warm, render
│   ├── server.bun.ts     Bun dev server (Vite middleware), the default
│   ├── preview.bun.ts    Bun preview server (the production build)
│   ├── server.express.ts Node/Express dev server (Vite middleware)
│   └── preview.express.ts Node/Express preview server
├── sitemap/              The sitemap step
├── domains/              Feature domains, each owning its routes and pages
│   ├── marketing/        Home, guides
│   ├── account/          Account, login
│   ├── catalog/          Product catalog — the Relay data-layer example
│   ├── contact/          Contact form (present when scaffolded with forms)
│   └── dashboard/        An LXD-style application: side navigation, views,
│                         a side panel and a modal
├── i18n/                 Locale configuration and message catalogs (en/fr/ar)
├── lib/                  Shared components (TopBar, ApplicationShell, …)
├── relay/                Relay environments on relay-runtime-network, the mock schema
├── styles/               Application CSS
├── assets/               Assets imported in code (bundled and hashed by Vite)
├── routes.tsx            Root route map, and the router's context type
├── Shell.tsx             The application inside #root, on both sides
└── types.ts              The initial data the page carries
schema.graphql            The GraphQL schema, by hand: the compiler and the mock read it
public/                   Files served verbatim at a fixed URL (favicon, robots.txt)
test/e2e/                 The server-matrix end-to-end suite
```

Domains are the unit of feature organisation: each owns its routes and pages, so
adding a feature is adding a domain rather than threading changes through shared
files. `src/assets/` and `public/` both ship by default — the former for assets
referenced in code, the latter for fixed-URL files — and either may be removed if
an application uses only one.

### Page layouts

Layouts are router wrappers, applied to routes with `group()` in
`src/routes.tsx`, so a page never renders its own frame. Every page except the
404 sits under `topBarLayout`: a top bar with the app's name, one link per area
of the boilerplate, and the theme and language selectors. The links are demo
navigation for exploring what the boilerplate ships — replace them with your
own. Under the top bar a page takes one of two layouts:

- `publicLayout` — the public pages: one constrained column.
- `applicationLayout` — the dashboard: `ApplicationShell` from `src/lib`,
  which is the design system's `ApplicationLayout` with its `SideNavigation`.
  Each dashboard page renders `ViewLayout` and `ContentLayout` inside it.

The dashboard's navigation is one tree of navigation items, built in
`src/domains/dashboard/hooks/useDashboardNavigation.ts`. The side navigation
renders it, and the breadcrumbs are projected from it: a page's trail is its
path in the tree, so a page never states its own position. `RouterLink` is the
`LinkComponent` that lets design-system components which render their own links
navigate through the router.

## Data layer (Relay)

The `catalog` domain demonstrates the app's [Relay](https://relay.dev) data
layer: `ProductList` fetches a page of products with `useLazyLoadQuery`, and
each `ProductCard` reads its own colocated `useFragment` — the component owns
its field selection, the parent query just spreads it.

**Data loads one way: through the route's `warm`.** The router gets the
page's Relay environment as its `context` (declared on `RouterRegister` in
`src/routes.tsx`), and a route's `warm` fetches its query into that
environment. In the browser the router runs `warm` on navigation and on hover
without waiting; on the server `warmRoute` waits for it and the page renders
from the filled store.

**What crosses to the browser is the server's responses, not its store.** The
network is built with [`relay-runtime-network`](https://www.npmjs.com/package/relay-runtime-network),
following its README's "SSR request-scoped recipe" and "Replay capture": on
the server, `createServerEnvironment` adds the library's replay collector, and
the page embeds the responses it captured. Only an answer that succeeded,
with data and no `errors`, reaches the server's store and is captured, and
only its `data` is embedded, never its `extensions`. A failed or partial
answer fails on the server like a failed status: the page renders that
query's loading state, no upstream error text reaches it, and the browser
fetches the query itself; failing the whole operation on any field error is
this application's policy, a conservative default, not the library's. To
relax it, accept the data in `failOnPartialAnswer`
(`src/relay/createServerEnvironment.ts`) when every errored path is
nullable, and still embed only the `data`, never the `errors`; in the browser, `createEnvironment`
answers the first operations from them through the library's hydrated replay
executor, once each, so the first render fetches nothing, and sends anything
else to the endpoint.

**By default the app needs no backend.** The network is assembled in
`src/relay/createNetwork.ts`, a short file that is yours to edit: an endpoint
uses the library's `httpExecutor` and `urlMiddleware`, and headers or
authentication are more middleware in its list (`headersMiddleware`,
`authMiddleware`; see the library's README). With no endpoint it runs every
operation in-process through the library's `localGraphExecutor`, against an
executable mock schema (`src/relay/schema.ts`, built
from the SDL in `schema.graphql`, at the project root, written by hand) backed by a small deterministic
catalog. Set `VITE_GRAPHQL_URL` to post operations to a real GraphQL endpoint
instead; the server passes the endpoint to the browser with the page.
A build without it prints a warning, because it serves the mock catalog; the
mock schema stays out of the main bundle either way.

**Generated artifacts are not committed.** Each `__generated__/` folder sits
beside its queries and is ignored by git (`.gitignore`) and Biome; the `dev*`
scripts keep it current with `relay:watch`, and every build, test and check
script compiles it first. The schema the compiler reads is `schema.graphql`,
at the project root, written by hand.

## Internationalisation (i18n)

The app is translated through
[`@canonical/i18n-core`](../../../packages/runtime/i18n) (negotiation,
catalogs, formatters — framework-agnostic, native `Intl`) and
[`@canonical/i18n-react`](../../../packages/react/i18n) (the `I18nProvider`
plus the `useTranslation` / `useLocale` / `useFormatters` hooks). Everything
app-specific lives in `src/i18n/`:

- `config.ts` — the `I18nConfig`: `locales: ["en", "fr", "ar"]`, default
  `en`, `rtlLocales: ["ar"]`. Locales are declared, never discovered.
- `en.ts`, `fr.ts`, `ar.ts` — one message catalog per locale. English is the
  reference: the other files are typed against its key set
  (`Record<MessageKey, MessageValue>`), so a missing translation is a compile
  error. Values support `{placeholder}` interpolation and plural records
  selected by `vars.count` via `Intl.PluralRules` (see `catalog.showing`,
  which Arabic spells out across all six CLDR categories).
- `catalogs.ts` — the `Record<Locale, Messages>` handed to the provider.

**How a request gets its language.** `renderPage` calls i18n-core's
`negotiateLocale(config, { cookieHeader, acceptLanguage })`: an explicit
`locale` cookie wins, then `Accept-Language` negotiation (exact tag, then base
language), then the default. `getDocumentAttributes` renders the matching
`<html lang dir>`, the `I18nProvider` receives it as the initial locale, and
the page's initial data carries it to the browser, so the first client render
agrees with the server markup; in the SPA cells (no SSR) `readInitialData`
runs the identical negotiation against `document.cookie` and
`navigator.languages`.

**Switching at runtime.** `LocaleSelector` (`src/lib/LocaleSelector`, built on
`useLocale`, listing each locale by its `Intl.DisplayNames` endonym) calls
`setLocale`; the shared locale source re-renders every subscribed component,
persists the choice to the `locale` cookie — which is what the server reads on
the next request — and updates `<html lang dir>` live.

**Adding a locale.** Add the tag to `locales` in `src/i18n/config.ts` (and to
`rtlLocales` if it is right-to-left), create a catalog file typed against
`MessageKey`, and register it in `catalogs.ts` — the selector, negotiation,
tests, and the Storybook toolbar list (`.storybook/preview.ts`) pick it up
from there. The type error you get until the catalog is complete is the point.

**Right-to-left.** `ar` exists to keep the RTL path honest: `getDirection` /
`getDocumentAttributes` flip `dir` with no app-side branching. Write styles with CSS
logical properties (`margin-inline-start`, `text-align: start`) so layouts
mirror structurally.

**What is (and is not) translated.** Everything a reader sees comes from the
catalogs: navigation, headings, labels, buttons, status words, the dashboard's
sample data, the design system's built-in text (the side navigation's skip
link and collapse toggle, landmark names, close buttons) and the developer
prose on the home and catalog pages. What stays as written is names, which are
the same in every language — the app's name, people, products, instances and
projects — and the product data the catalog's API returns. Code names inside
translated prose sit between backticks in every catalog, and `CodeMessage`
(`src/lib/CodeMessage`) renders them as code. Numbers, sizes, prices and
relative times go through `useFormatters`, so the same data renders as
`2.4 TB` and `2 minutes ago` in English, `2,4 To` and `il y a 2 minutes` in
French.

In Storybook, every story is wrapped in the provider by a `withI18n` decorator
and the toolbar's Locale menu (globe icon) switches the story's language.

## Conventions

Import aliases (`#lib`, `#i18n`, `#relay`, and `#domains/<name>` for each
domain) are Node subpath imports declared in `package.json`, one per barrel
and no wildcards, resolved natively by Vite and TypeScript without a resolver
plugin. Linting and formatting run through Biome (`bun run check`). The
application is built on `@canonical/react-ds-global`, `@canonical/react-ds-global-form`,
`@canonical/react-ds-app`, `@canonical/react-ssr`,
`@canonical/router-react`, and the shared design tokens — the same packages every
Canonical application uses, so conventions carry across projects.
