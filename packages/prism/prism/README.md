# @canonical/prism

The site engine of Prism: the navigation, the layout, the command palette, the
search page, the lenses and the server render of a site that documents a
knowledge graph, and the four projections that draw any thing of that graph. It reads the
site's own route table; it creates no route table and no Relay environment of
its own, a provider only when the site replaces a projection or its text,
and it does not know Relay's store.

## Installation

```bash
bun add @canonical/prism
```

React, React DOM, `react-relay`, `relay-runtime`, `@canonical/router-core`,
`@canonical/router-react` and `@canonical/react-hooks` are peer dependencies:
the site and the engine must share one copy of each, or the router's and the
preferences' contexts split. `@xyflow/react` is an optional peer dependency,
needed only by a site that imports `@canonical/prism/definitions`.

## Styles

Each component imports its own stylesheet from its module; a site's bundler
puts it in the site's stylesheet, which the server's page links. There is no
separate sheet to link.

Every rule sits in the `lib` cascade layer, which `@canonical/styles` declares
for a library outside the design system: above every design-system layer and
below `app`, so a site overrides the engine from its own `@layer app`.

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
`node` a `Chip` draws. **`mentions` is a seam that nothing fills yet:** the
contract cannot say which things a text mentions, so the list is always
empty today, and it fills when the contract can serve them.

```tsx
<Prism overrides={overrides} Text={SiteText}>
  {/* the site */}
</Prism>
```

A docs site's `SiteText` is about ten lines, written for the day mentions
arrive: it hands `text` to the site's Markdown renderer, and gives that
renderer one replacement for links. The link replacement calls
`findMention(mentions, href)`, which today finds nothing; when it finds a thing,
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
given the route's `q`, so the server renders them. On the server the search
page reads only what `warm` put in the store and never fetches: when the
answer is not there, because `warm` failed or the route has none, it says
"Search is unavailable." In the browser, a failed search shows no things in
the palette, whose lenses still work, and the same sentence on the search
page; the rest of the page stays.

```tsx
const searchRoute = route({
  url: "/search",
  search: qSchema, // any Standard Schema that reads `q` as a string
  content: () => <SearchPage graph />,
  warm: (_params, { q }, { context, signal }) =>
    warmSearch(context.environment, q, { signal }),
});
```

### Compiling the fragments in a site

A site's own queries spread the projections' fragments, so its
relay-compiler must read them. They are in the built package's
`dist/esm/lib/graphql` folder, with their tags kept, beside the lenses'
queries; the search query is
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

## Lenses over the graph

The engine declares two kinds of lens itself. Each is a function that returns
ordinary routes, which the site spreads into its route table beside its own,
under its own site wrapper.

### A lens over a class of things

`entityLens` lists the things of one class and gives each thing its views. No
site uses it yet: it reads the slots, which the docs site's graph serves once
pragma-web pins the pragma-core release that carries them, and the docs site
adopts it then.

```tsx
import { articleView, entityLens, factsView } from "@canonical/prism";

const standardsRoutes = entityLens({
  name: "standards",
  url: "/standards",
  class: "cs:CodeStandard",
  lens: { label: "Standards", order: 4, shortcut: "4" },
  views: { article: articleView, facts: factsView },
});
```

- The list route, `standards` at `/standards`, carries `meta.lens`. It lists
  one page of the class's things, a hundred at a time, as the graph pages
  them, and says how many of the class's things the page holds. "Previous
  page" and "Next page" are links, `?before=` and `?after=` a cursor, which
  the route's `warm` reads, so every page works without scripts. The page is
  drawn in DataViews, as a table, or as cards once scripts run and the
  reader asks for them; it offers no search or sort, since those would cover
  the page and not the class.
- Each view is a route of its own, `standards:article` and `standards:facts`:
  the first at `/standards/:uri`, the others at `/standards/:uri/facts`, in
  the order the views are declared. View keys are lowercase words
  (`[a-z][a-z0-9-]*`). The views share one router wrapper that draws the
  thing's `PageHeader` and the list of its views, so the header stays
  mounted while the reader moves between them. The first view is the
  class's home (`meta.home`), so every chip, row and card of a thing of the
  class links to it. An address nothing in the graph has answers 404.
- Without `views`, a thing has one view, `factsView`. A view is either
  `{ label, content, warm? }`, where `content` receives the thing's `uri`, or
  `{ label, sections }`, each section `{ id, heading, content, warm? }` drawn
  under its heading. `warm` fetches what the view reads, as
  `warm(uri, { environment, signal })`, so the server renders it.
- `factsView` lists the thing's facts by name; `articleView` draws its
  definition through the site's `Text`, when it says more than the
  description the header shows.

### Definitions

`definitionsLens` draws the ontologies the graph has loaded, from the
contract alone. It is the package's `@canonical/prism/definitions` entry, so
that only a site that imports it needs React Flow.

```tsx
import { definitionsLens } from "@canonical/prism/definitions";

const definitionsRoutes = definitionsLens({
  name: "definitions",
  url: "/definitions",
  lens: { label: "Definitions", order: 3, shortcut: "3" },
});
```

- `definitions`, at `/definitions`, and `definitions:term`, at
  `/definitions/:term`, share a wrapper that draws the tree of every class
  by superclass and every property, so it stays mounted while the reader
  moves. A class in a cycle of superclasses is drawn once, the cycle broken
  at its least IRI. A term is a class or a property, by compact name or IRI;
  its page is the term's inspector (its text, facts and properties) and, for
  a class, its neighbourhood: the class it specialises, the classes that
  specialise it, the classes its properties point to and those whose
  properties point to it. A term the graph does not have answers 404.
- `definitions:overview`, at `/definitions/overview`, draws every class on
  one canvas joined to its superclass, with React Flow. The site installs
  `@xyflow/react`, an optional peer dependency that only this entry reaches.
  The overview imports it lazily and in the browser, so it is in no other
  page's bundle; the server sends a pointer to the tree in its place, which
  is also what a reader without scripts gets.

### What every lens page guarantees

On the server a lens page renders only what its routes' `warm` put in the
store and never fetches; the page embeds those records and no others. When an
answer is missing it says "The graph did not answer.", never the upstream
error. The browser hydrates the same markup from the same records, then
fetches what the server could not answer. The routes' `warm` read the Relay
environment from the router's context, `context.environment`. Controls that
need scripts are drawn only once scripts run.

## The server step

`renderPage` is one step of the site's server:

```ts
import { renderPage } from "@canonical/prism/server";

export default function page(request: Request, html: string) {
  const { environment, readRecords } = createServerEnvironment({ graphqlUrl });

  return renderPage(request, {
    routes,
    notFound,
    middleware,
    Shell,
    context: { environment },
    data: () => ({ records: readRecords() }),
    html,
  });
}
```

It answers GET and HEAD (405 otherwise; HEAD gets GET's status and headers
without a body), applies the site's `middleware` as the browser's router does,
resolves the redirect or the status,
waits for the matched routes' `warm`, then streams the document with the
router state and what `data` returned embedded as `PageData`. One five-second
deadline bounds the whole answer: when `warm` has not settled by then, the page
fails closed with a 503, because a `warm` still running may be a guard about to
redirect; a deadline passing while the shell renders also answers 503, and a
stream still running at the deadline is cut. Pages carry
`Cache-Control: private, no-cache`.

The site writes its own `Shell` (its providers around the router's outlet,
receiving `router` and `context`), its own Relay environments and its own
browser entry, which reads `PageData` from `window[INITIAL_DATA_KEY]` and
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
| `entityLens`, `factsView`, `articleView` | `@canonical/prism` | The routes of a lens over a class of things, and two views of a thing; no site uses them yet |
| `EntityView`, `EntityViewProps`, `EntitySection`, `EntityWarm` | `@canonical/prism` | What a view or a section is, receives and fetches, for a site writing its own |
| `definitionsLens`, `DefinitionsLensOptions`, `DefinitionsLensRoutes` | `@canonical/prism/definitions` | The routes of the Definitions lens, its options and its routes |
| `PrismRouteMeta`, `Lens` | `@canonical/prism` | The route meta Prism reads: `lens`, `lensOf` and `home` |
| `ShellProps`, `PageData` | `@canonical/prism` | What the site's Shell and browser entry receive |
| `renderPage`, `RenderPageOptions` | `@canonical/prism/server` | The server step |

Each projection and its plain view, the provider and `Prose` export their
props types.

CSS classes start with `prism-`. Every colour, size and space comes from the
design system's tokens, and the chip and the card are the design system's
own.
