# @canonical/prism

The site engine of Prism: the navigation, the layout, the command palette, the
search page and the server render of a site that documents a knowledge graph.
It reads the site's own route table; it creates no route table, no provider
tree and no Relay environment of its own.

## Installation

```bash
bun add @canonical/prism
```

React, React DOM, `react-relay` and `relay-runtime` are peer dependencies.

## A lens is its routes

A lens is a section of the site with an entry in the navigation. It is a set
of ordinary router routes: its list route carries `meta.lens` (label, icon,
shortcut), and every other route of the lens names the list route in
`meta.lensOf`, so the navigation marks the lens on those pages too.

```tsx
import type { PrismRouteMeta } from "@canonical/prism";
import { warmQuery } from "@canonical/prism";
import { group, route, wrapper } from "@canonical/router-core";

const routes = group(siteLayout, {
  components: route({
    url: "/components",
    content: ComponentsPage,
    warm: (_params, _search, { context, signal }) =>
      warmQuery(context.environment, componentsQuery, {}, { signal }),
    meta: { lens: { label: "Components", shortcut: "2" } },
  }),
  component: route({
    url: "/components/:uri",
    content: ComponentPage,
    meta: { lensOf: "components" },
  }),
});

declare module "@canonical/router-react" {
  interface RouterRegister {
    routes: typeof routes;
    meta: PrismRouteMeta;
    context: { readonly environment: Environment };
  }
}
```

## The frame

`SiteLayout` puts the navigation in a column of its own, off the grid at a
fixed width, and the page on the intrinsic grid of `@canonical/styles`
(`.grid.intrinsic`), corrected so a phone keeps four columns. Put it in a router
wrapper every page shares, and it stays mounted while the reader moves.

```tsx
const lenses = ["components", "standards"] as const;

const siteLayout = wrapper({
  id: "site",
  component: ({ children }) => (
    <SiteLayout
      navigation={
        <>
          <CommandPalette items={lenses} search="search" />
          <Navigation items={lenses} />
        </>
      }
    >
      {children}
    </SiteLayout>
  ),
});

const searchRoute = route({
  url: "/search",
  content: () => <SearchPage items={lenses} />,
});
```

- `Navigation` lists the named lenses, in order; a name that is not a route
  fails to compile. A lens's shortcut opens it on one key press.
- `CommandPalette` is a link to the search page that, with scripts, opens a
  native `<dialog>` holding one combobox. `/` opens it.
- `SearchPage` does the palette's job at its own address, reading `?q=`, so
  it works without scripts.

## The server step

`renderPage` is one step of the site's server. It decides the redirect or the
status, waits for the matched routes' `warm`, and streams the document with the
router state and the fetched records embedded as `PageData`.

```ts
import { renderPage } from "@canonical/prism/server";

export default function page(request: Request, html: string) {
  return renderPage(request, {
    routes,
    notFound,
    middleware,
    Shell,
    environment: createEnvironment({ graphqlUrl }),
    html,
  });
}
```

The site writes its own `Shell` (its providers around the router's outlet), its
own Relay environment file and its own browser entry, which reads `PageData`
from `window[INITIAL_DATA_KEY]`, seeds the environment with `records` and
passes `router` to `createRouter` as `hydratedState`.

## Exports

| Export | From | What it is |
| --- | --- | --- |
| `Navigation` | `@canonical/prism` | The list of lenses |
| `SiteLayout` | `@canonical/prism` | The frame: navigation column, header band, page |
| `CommandPalette` | `@canonical/prism` | The search link and dialog |
| `SearchPage` | `@canonical/prism` | The search page |
| `warmQuery` | `@canonical/prism` | Fetches a query ahead of the page, in a route's `warm` |
| `PrismRouteMeta`, `Lens` | `@canonical/prism` | The route meta Prism reads |
| `ShellProps`, `PageData` | `@canonical/prism` | What the site's Shell and browser entry receive |
| `renderPage`, `RenderPageOptions` | `@canonical/prism/server` | The server step |

CSS classes start with `prism-`. Every colour, size and space comes from the
design system's tokens.
