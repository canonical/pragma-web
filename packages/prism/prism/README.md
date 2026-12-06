# @canonical/prism

The site engine of Prism: the navigation, the layout, the command palette, the
search page and the server render of a site that documents a knowledge graph,
and the four projections that draw any thing of that graph. It reads the
site's own route table; it creates no route table and no Relay environment of
its own, and a provider only when the site replaces a projection.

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

## Drawing a thing: four projections on slots

Every node of the graph answers the same eight questions, its slots: `label`,
`category`, `description`, `facts`, `location`, `parent`, `status` and
`version`, under `_meta.slots`. Four components draw any thing from them, and
none knows about a specific kind of thing:

| Projection | Where | What it shows |
| --- | --- | --- |
| `Chip` | In a sentence, or alone | The label, in the design system's chip |
| `Row` | One line of a list | The label, the category, the status |
| `Card` | A tile on the grid, in the design system's card | The label, category, location, description, version, status and three facts |
| `PageHeader` | The top of a thing's page | The parents, the label as the heading, the category, location, version, status and description |

A slot a thing does not have takes no room. Each reads its own fragment,
which a page spreads in its query (`...PrismChip_node`, `...PrismRow_node`,
`...PrismCard_node`, `...PrismPageHeader_node`), and links the thing to its
page when its class has a home route: a route whose only param is `:uri`
and whose `meta.home` names the class. A label with no text is replaced by
the thing's compact name, then its IRI, so no link or heading is unnamed.
The projections and their plain views read Relay fragments (a fact or a
location that names a thing is drawn as that thing's chip), so they render
inside the site's `RelayEnvironmentProvider` and its `RouterProvider`.

```tsx
const routes = group(siteLayout, {
  component: route({
    url: "/components/:uri",
    content: ComponentPage,
    meta: { lensOf: "components", home: "ds:UIBlock" },
  }),
});

function ComponentPage({ params }: { params: { uri: string } }) {
  const { node } = useLazyLoadQuery<ComponentPageQuery>(componentPageQuery, {
    uri: params.uri,
  });
  return node ? <PageHeader node={node} /> : null;
}
```

The home route of a thing is the one for its nearest class that has one, so a
route home to `ds:UIBlock` shows components and subcomponents alike. A class
is named by its IRI or by its compact name as the graph gives it
(`_meta.curie`), one way across the route table: a home route with another
param, two routes for one class, or one class named both ways on two routes
is refused with an error. The thing's IRI is the route's `uri`.

### Replacing a projection for a class

A site replaces any of the four for a class through one map, passed once to
the `Prism` provider. The keys of each entry are `chip`, `row`, `card` and
`header`. A replacement receives the props of the plain view it replaces
(`ChipView`, `RowView`, `CardView`, `PageHeaderView`: the thing's `uri`, its
`slots` and the name of its `home` route) and can render that view itself.

```tsx
function TokenCard({ children, ...props }: CardViewProps) {
  return (
    <CardView {...props}>
      <TokenSwatch uri={props.uri} />
      {children}
    </CardView>
  );
}

const overrides = {
  "ds:Token": { card: TokenCard },
} satisfies ProjectionOverrides;

<Prism overrides={overrides}>{/* the site */}</Prism>;
```

A replacement for a class applies to its subclasses, unless a nearer class
has its own for the same projection. The graph serves each thing's class
(`_meta.type`) and every ancestor of it (`superclasses`), each with its own
ancestors. The engine orders them nearest first by how many ancestors each
has: an ancestor of a class always has fewer, so every class comes before its
superclasses whatever order the graph lists them in, and ancestors on
separate branches keep the graph's order. It then takes the first class with
a replacement. A provider must list every ancestor in `superclasses`, not
only the direct ones.

### Text from the graph

The engine reads no markup. `Prose` draws a text from the graph, such as a
description, and on its own draws it as plain paragraphs, parted on blank
lines, each trimmed and otherwise as written: no markup is interpreted and
no link is followed. It needs neither Relay nor a router. A site that wants
more passes its own component as `Text` to `Prism`, beside `overrides`. It
receives exactly `{ text, mentions }`: the text untouched, and the things it
mentions, each a `Mention` with its `uri`, its compact name `curie` and the
`node` a `Chip` draws. The contract cannot yet say which things a text
mentions, so `mentions` is empty for now; it fills when the contract can
serve them.

```tsx
<Prism overrides={overrides} Text={SiteText}>
  {/* the site */}
</Prism>
```

A docs site's `SiteText` is about ten lines: it hands `text` to the site's
Markdown renderer, and gives that renderer one replacement for links. The
link replacement calls `findMention(mentions, href)`; when it finds a thing,
it draws `<Chip node={mention.node} />`, which shows the thing's own label
rather than the words of the link, and otherwise it draws an ordinary link.
`findMention` matches a target by IRI or compact name, as written or
percent-encoded, reserved characters included. Only links are read this way,
so a bare `ds:Button` in a sentence stays text. Because `Text` is a
component, it can use hooks and be memoised.

### Finding things

`graph` is off by default, and then neither the palette nor the search page
sends any query. The contract has no `search` field yet, so leave it off
until it does. With `graph`, the command palette lists the things the graph's `search` field
finds after the lenses, and the search page lists them below the lenses, each
drawn as a `Row`. The search route's `warm` fetches them with `warmSearch`,
given the route's `q`, so the server renders them. A failed search shows no
things in the palette, whose lenses still work, and says "Search is
unavailable." on the search page; the rest of the page stays.

```tsx
const searchRoute = route({
  url: "/search",
  search: qSchema, // any Standard Schema that reads `q` as a string
  content: () => <SearchPage graph items={lenses} />,
  warm: (_params, { q }, { context, signal }) =>
    warmSearch(context.environment, q, { signal }),
});
```

### Compiling the fragments in a site

A site's own queries spread the projections' fragments, so its
relay-compiler must read them. They are in the built package's
`dist/esm/lib/graphql` folder, with their tags kept; the search query is
apart, in `dist/esm/lib/searchQuery`, and is added only by a site whose
schema has the `search` field, since it does not compile without it. A
single-project relay config takes one source folder, so the site uses a
multi-project config, and its `excludes` must not exclude `node_modules`
(relay-compiler's default does):

```json
{
  "sources": {
    "src": "site",
    "node_modules/@canonical/prism/dist/esm/lib/graphql": "site"
  },
  "excludes": ["**/__generated__/**"],
  "projects": {
    "site": {
      "schema": "schema.graphql",
      "language": "typescript",
      "eagerEsModules": true,
      "output": "src/__generated__",
      "schemaConfig": {
        "nodeInterfaceIdField": "uri",
        "nodeInterfaceIdVariableName": "id"
      }
    }
  }
}
```

With `graph` on, add `"node_modules/@canonical/prism/dist/esm/lib/searchQuery":
"site"` to `sources`. The site's schema needs the contract's slots; a test
compiles exactly this project against the built package.

### The schema the projections are written against

The slots are not yet in this repository's contract
(`@canonical/prism-contract`), and neither is the `search` field. The
engine's queries are written against the contract with both, which exist
only in `src/testing/schema/`: `slots.graphql` copies the slots of the
published contract exactly, and `search.graphql` holds the search field.
`scripts/writeSchema.ts` merges them into the contract for relay-compiler,
and the tests and stories answer the queries from fixtures through the same
files. The compiled artifacts are committed, so the package builds with
`tsc` alone and a site needs no bundler transform.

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
| `Chip`, `Row`, `Card`, `PageHeader` | `@canonical/prism` | The four projections of a thing |
| `ChipView`, `RowView`, `CardView`, `PageHeaderView` | `@canonical/prism` | Their plain views, for a replacement to reuse |
| `Prism`, `ProjectionOverrides` | `@canonical/prism` | The provider of a site's replacements and text component, and the map |
| `Prose`, `TextProps`, `Mention`, `findMention` | `@canonical/prism` | Text from the graph, the site's text component's props, and the lookup of a link's mentioned thing |
| `warmSearch` | `@canonical/prism` | Fetches a search ahead of the search page |
| `SiteLayout` | `@canonical/prism` | The frame: navigation column, header band, page |
| `CommandPalette` | `@canonical/prism` | The search link and dialog |
| `SearchPage` | `@canonical/prism` | The search page |
| `warmQuery` | `@canonical/prism` | Fetches a query ahead of the page, in a route's `warm` |
| `PrismRouteMeta`, `Lens` | `@canonical/prism` | The route meta Prism reads: `lens`, `lensOf` and `home` |
| `ShellProps`, `PageData` | `@canonical/prism` | What the site's Shell and browser entry receive |
| `renderPage`, `RenderPageOptions` | `@canonical/prism/server` | The server step |

Each projection and its plain view, the provider and `Prose` export their
props types.

CSS classes start with `prism-`. Every colour, size and space comes from the
design system's tokens, and the chip and the card are the design system's
own.
