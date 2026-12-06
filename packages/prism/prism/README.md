# @canonical/prism

The site engine of Prism: the navigation, the layout, the command palette, the
search page and the server render of a site that documents a knowledge graph.
It reads the site's own route table; it creates no route table, no provider
tree and no Relay environment of its own, and it does not know Relay's store.

## Installation

```bash
bun add @canonical/prism
```

React, React DOM, `react-relay`, `relay-runtime`, `@canonical/router-core`,
`@canonical/router-react` and `@canonical/react-hooks` are peer dependencies:
the site and the engine must share one copy of each, or the router's and the
preferences' contexts split.

## Styles

Each component imports its own stylesheet from its module, as the design
system's component packages do. Link the whole set from the site's entry
stylesheet so the frame is styled from the first paint:

```css
@import url("@canonical/styles");
@import url("@canonical/prism/index.css");
```

## A lens is its routes

A lens is a section of the site with an entry in the navigation. It is a set
of ordinary router routes: its list route carries `meta.lens` (label, place,
icon, shortcut), and every other route of the lens names the list route in
`meta.lensOf`, so the navigation marks the lens on those pages too. The
navigation, the palette and the search page all read the lenses from the
route table; there is no list to keep beside it.

```tsx
import type { PrismRouteMeta } from "@canonical/prism";
import { warmQuery } from "@canonical/prism";
import { route } from "@canonical/router-core";

const componentsRoutes = {
  components: route({
    url: "/components",
    content: ComponentsPage,
    warm: (_params, _search, { context, signal }) =>
      warmQuery(context.environment, componentsQuery, {}, { signal }),
    meta: {
      lens: { label: "Components", order: 2, icon: <ComponentsIcon />, shortcut: "2" },
    },
  }),
  component: route({
    url: "/components/:uri",
    content: ComponentPage,
    meta: { lensOf: "components" },
  }),
};

declare module "@canonical/router-react" {
  interface RouterRegister {
    routes: typeof routes;
    meta: PrismRouteMeta;
    context: { readonly environment: Environment };
  }
}
```

The route table is checked on the first render and the first request: a
malformed `meta.lens`, a lens whose list route takes parameters, two lenses in
one place or on one key, a lens on the palette's `/`, or a `lensOf` that names
no lens is an error.

## The frame

`SiteLayout` puts the navigation in a column of its own, off the grid at a
fixed width, and the page on the intrinsic grid of `@canonical/styles`
(`.grid.intrinsic`), corrected so a phone keeps four columns. Put it in a router
wrapper every page shares, and it stays mounted while the reader moves.

```tsx
const siteLayout = wrapper({
  id: "site",
  component: ({ children }) => (
    <SiteLayout
      navigation={
        <>
          <CommandPalette search="search" />
          <Navigation />
        </>
      }
    >
      {children}
    </SiteLayout>
  ),
});

const searchRoute = route({ url: "/search", content: () => <SearchPage /> });
```

- `Navigation` lists the lenses in their order. A lens's shortcut opens it on
  one key press, unless the reader turned shortcuts off.
- `CommandPalette` is a link to the search page that, with scripts, opens a
  native `<dialog>` holding one combobox. `/` opens it; Escape closes it and
  gives focus back to the link.
- `SearchPage` does the palette's job at its own address, reading `?q=`, so
  it works without scripts.

## The server step

`renderPage` is one step of the site's server:

```ts
import { renderPage } from "@canonical/prism/server";

export default function page(request: Request, html: string) {
  const { environment, readRecords } = createServerEnvironment({ graphqlUrl });

  return renderPage(request, {
    routes,
    notFound,
    Shell,
    context: { environment },
    data: () => ({ records: readRecords() }),
    html,
  });
}
```

It answers GET and HEAD (405 otherwise), resolves the redirect or the status,
waits for the matched routes' `warm`, then streams the document with the
router state and what `data` returned embedded as `PageData`. One five-second
deadline bounds the whole answer: when `warm` has not settled by then, the page
fails closed with a 503, because a `warm` still running may be a guard about to
redirect; a stream still running at the deadline is cut. Pages carry
`Cache-Control: private, no-cache`.

The site writes its own `Shell` (its providers around the router's outlet,
receiving `router` and `context`), its own Relay environments and its own
browser entry, which reads `PageData` from `window[INITIAL_DATA_KEY]` and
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
| `index.css` | `@canonical/prism/index.css` | Every stylesheet the engine ships |

CSS classes start with `prism-`. Every colour, size and space comes from the
design system's tokens.
