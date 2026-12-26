# @canonical/dataviews-svelte

The Svelte 5 bindings for `@canonical/dataviews-core`: the root, its table, its controls, `createColumns` and what reads the root, with a table that mounts only the rows in view and the adapters for SvelteKit 3 in entries of their own. Every approved name is drawn. The package stays private until the other renderers are done.

An application imports it by its name:

```svelte
<script lang="ts">
  import {
    DataViews,
    DataViewsPagination,
    DataViewsTable,
  } from "@canonical/dataviews-svelte";
  import { columns } from "./columns.js";
  import { provider } from "./provider.js";
</script>

<DataViews {provider}>
  <DataViewsTable {columns} label="Machines">
    <columns.Content column="status">
      {#snippet cell({ value })}<b>{value}</b>{/snippet}
    </columns.Content>
  </DataViewsTable>
  <DataViewsPagination />
</DataViews>
```

Keep the provider a constant, or in `$state.raw`: `$state` hands back a copy, which the root refuses. The refusal comes in the browser only. A server makes no copy, so a page with this mistake renders there and fails when it hydrates.

A long table mounts only the rows near its viewport when the application hands it a descriptor from the entry that holds that work, which no other import loads:

```svelte
<script lang="ts" module>
  import { virtualizeRows } from "@canonical/dataviews-svelte/virtualization";

  const virtualization = virtualizeRows({ estimatedRowHeight: 24 });
</script>

<DataViewsTable {columns} label="Machines" {virtualization} tableProps={{ style: "max-block-size: 24rem" }} />
```

In SvelteKit 3, the page's `load` answers the rows and SvelteKit moves the address:

```svelte
<script lang="ts">
  import { createDataViewsProvider } from "@canonical/dataviews-core";
  import { DataViews, DataViewsTable } from "@canonical/dataviews-svelte";
  import { useKitNavigation, useLoadedSource } from "@canonical/dataviews-svelte/kit";
  import { capabilities, columns, machines } from "./machines.js";

  const { data } = $props();

  const provider = createDataViewsProvider({
    collection: machines,
    source: useLoadedSource(() => data.machines, { capabilities }),
    navigation: useKitNavigation(),
  });
</script>

<DataViews {provider}><DataViewsTable {columns} label="Machines" /></DataViews>
```

## What is drawn

| Name | Draws |
| --- | --- |
| `DataViews`, `getDataViews`, `useDataViewsValue`, `useReset` | The root, and what reads it: its scope, one value of it, and what a reset would do |
| `DataViewsTable`, `createColumns` and the list's own `Content` | The table, its header menus, and what an application draws in a cell or a heading |
| `DataTableSettingsMenu` | The table's settings, given to a table with an `id` as its `settings` |
| `DataViewsPagination` | The pagination bar |
| `DataViewsSearch` | The search |
| `DataViewsFilters` | The filters form |
| `DataViewsQueryBar` | The query bar, with its quick filters and its narrow sheet |
| `DataViewsSortPanel` | The ordering as a list of terms |
| `DataViewsSavedViews` | The saved views, over a provider given a store |
| `DataViewsActionBar` | The count of selected rows and the actions over them |
| `./virtualization` | `virtualizeRows` |
| `./kit` | `useKitNavigation` and `useLoadedSource` |

The action bar's control that clears the selection says its name in a tooltip, a moment after the pointer or the keyboard's focus rests on it. The tooltip stands in the page's `body`, as React's does, and a page before scripts run has the control and its name alone.

## Styles

The parts draw the class names, nesting and state attributes that the shared stylesheets select, and import those sheets as they are, from `@canonical/styles-dataviews`, `@canonical/styles-ds-global` and `@canonical/svelte-ds-global-form`. No entry brings a stylesheet of the package's own. The three sheets under `src/lib` are the prototypes', described below: they are built into `dist`, and no entry reaches them. `src/storybook/noScripts.css` is the stories': it shows, in a browser that runs scripts, what a page without them shows.

Those sheets assume the design system's global styles, which the page loads. Without them the table cannot be used: its checkboxes have no size and its columns do not line up.

The button and the tooltip are the design system's markup over its shared sheets, private to the package: the Svelte design system's own read other sheets, which give the same classes other rules.

The query bar is made of five blocks with sheets of their own: the filter button, the filter options, the query chip, the chips' list and the query input. They stand in `src/lib/component` and `src/lib/group`, work without a provider, and no entry exports them.

```css
@import url("@canonical/styles");
@import url("@canonical/svelte-ds-global-form/index.css");
```

`@canonical/styles` carries the tokens, the base rules and the `.app` context the table assumes: draw it inside an element with the `.app` class. `@canonical/svelte-ds-global-form/index.css` carries the chrome of the pagination's selects and of the inputs in a quick filter's panel.

The icons are `@canonical/ds-assets` icons, which the application serves at `/icons`:

- `chevron-up` and `chevron-down`: the sorts, the selects and the filter buttons.
- `menu-contextual` and `settings`: a heading's menu and the table's settings.
- `skip-to-start`, `chevron-left`, `chevron-right` and `skip-to-end`: the ways to another page.
- `search`, `close` and `spinner`: the query bar, and the action bar's control that clears the selection.
- `checkmark` and `minus`, from the shared sheets: the checkboxes.
- `search` and `status-small`, from the shared sheets: the marks of a condition.

## Prototypes

Four parts are prototypes, each marked `@experimental`: no entry of the package exports them, and each may change or be withdrawn. They stand in `src/lib` beside the parts they will join, and a story or a test imports each from its own folder.

| Prototype | Stands in | Draws |
| --- | --- | --- |
| `RendererSwitch` | `src/lib/common/RendererSwitch` | One of several renderers of a collection, and once scripts run the choice between them |
| `DataViewsCards` | `src/lib/pattern/DataViewsCards` | The records of the page as a list of cards, over the list `createColumns` returned |
| `DataViewsChart` | `src/lib/pattern/DataViewsChart` | One field's facet, as bars or as a range, with its numbers in a table |
| `DataViewsChartWithTable` | `src/lib/pattern/DataViewsChartWithTable` | A chart and the table of its records, behind the switch |

Each of the three renderers takes an optional `provider`, as the table does, and reads the enclosing root without one. `StatusItem`, in `src/lib/common`, is private to the cards and the chart. Each prototype but the chart with its table imports a `styles.css` that stands beside it: the only stylesheets under `src/lib`, provisional until the shared sheets carry their rules.

Their stories are the twins of React's, under React's titles: `patterns/DataViews/Renderers/DataCards`, `DataChart` and `DataChartWithTable`. The switch has no stories of its own, in React either: the cards' "Table or cards" and the chart with its table show it. All twenty-one of React's stories are drawn. The three that are REST backed reach the endpoint that Mock Service Worker answers in the browser, as the stories of the data sources do.

Each of the three renderers has a written page of recipes beside its stories, the twin of React's. It says first that the part is a prototype and that no entry exports it.

### What is missing for production

- A ruling that admits a renderer in React, Lit and Svelte at once, with its public name, its props and its entry. `DataViewsCards`, `DataViewsChart`, `DataViewsChartWithTable` and `RendererSwitch` are the names the prototypes go by here, not approved ones.
- Rows in the design system's graph and an anatomy for each, and then `@implements` on each component, which the prototypes do not carry.
- Shared stylesheets. The sheets of React's cards, chart and switch, and of the design system's Card and Cards group, exist only in React's packages. Until they are shared, the prototypes draw React's class names and keep provisional rules of their own, and the cards' sheet restates the design system's card and its group, value for value, instead of reading them.
- A design for cards, for charts and for the switch, and a segmented control from the design system in place of the switch's buttons.
- The rules of the chart in the core: its ticks, its status, the facets that answer the applied filter and search, and when two facets say the same. They are copied here from React, in `src/lib/pattern/DataViewsChart/common`, and can drift from it.
- Shared scenarios of the core for all four, which every binding passes. The prototypes are proven by this package's own tests and by their stories only.
- A chart that measures its text. The drawings estimate a label's width from its count of characters, and scale their text with their width.
- For the cards: virtualization, an image and a menu on a card, and columns hidden and ordered as a table's settings do.
- For the switch: its choice kept in the address or in a saved view. It is held only while the switch is mounted.
- The words of a refusal. The list's own `Content` used outside the cards or the table of its list says "table", whichever refuses it.
- The chart with its table over a provider of its own is a root of its own, so a provider that is no provider is refused in the root's name, `DataViews`.
- The package's build. `svelte-package` builds every file under `src/lib`, so the prototypes are built although no entry reaches them; one test walks the imports of every entry to show that none does.
- Keyboard journeys of their own for most of the stories, and a run of the package's own in Firefox and WebKit. The core holds four journeys over these parts: the cards' "Selectable" and "Table or cards", the chart's "Counts beside filters" and the chart with its table's "Default". Every other story has only the walk that reaches each of its controls forwards and backwards and sees its focus. All of them pass in Chromium, the only browser the package's own run covers; outside that run, all 25 walks passed in WebKit 26.5 too, and in Firefox 151 once adapted to headless Firefox, where a Tab past the last control moves nowhere.

## Layout

- `src/lib` holds the entries. `pattern` holds the components, each with its private parts in `common`, but for `DataTableSettingsMenu`, which stands in `subcomponent`; `columns` and `scope` hold the functions; `kit` and `virtualization` hold the entries of those names; `component` and `group` hold the query bar's blocks, which are private, as `reactivity`, `focus` and `common` are.
- `src/examples` holds what the types accept, and in `RefusedCells.svelte` and `refused.test-d.ts` what they refuse.
- `src/storybook` holds what the stories share.
- `src/docs` holds the documentation: the general pages, the guides, the messages, and the data sources over a REST and a GraphQL endpoint, which Mock Service Worker answers in the browser. `src/docs/guides/BuildARenderer` holds the guide that builds a renderer of one's own in four steps, with its lists and their stories, which no entry exports. The written page of a part stands beside its stories in `src/lib`, and the package ships none of them.
- `src/testing/integration` holds the tests, and `testing` what they read: the page of a shared scenario, the fixtures, the pages compiled for a server, what compiles a story, what bundles a consumer, and in `testing/kit` a SvelteKit 3 application with its journeys.

| Entry | Holds |
| --- | --- |
| `.` | The root, its parts, `createColumns` and what reads the root |
| `./virtualization` | `virtualizeRows` |
| `./kit` | The adapters for SvelteKit 3, an optional peer that no other entry imports |

The peer allows SvelteKit 3 alone, and npm holds an optional peer to its range wherever it is installed. So npm refuses this package beside SvelteKit 2, even in an application that never imports `./kit`.

## Checks

- `bun run build` builds the package with `svelte-package`, and `bun run build:all` its Storybook too.
- `bun run check` reports what is not formatted or linted, compiles the types and every example, and checks the package's structure with `webarchitect package-svelte`. The accepted examples compile, and each refused one fails without its `@ts-expect-error`. `bun run check:fix` writes the formatting.
- `bun run test` runs every one of the core's shared scenarios over a page drawn in Svelte, and the binding's own tests of its wiring, server rendering, hydration and accessibility. A page before scripts run is compiled for a server once, before the tests, and so is the package itself. Three tests render a server's pages with no `window` and no `document`, as a server does: the public parts, the prototypes and the guide's lists. The tests of hydration read the server's markup in a document. One test bundles a consumer that imports the package by its name: the root loads, and holds nothing of the body that virtualizes rows and nothing of SvelteKit. The same run holds each entry to its approved list of names, every public name to its `@experimental` tag, and the stories and pages of this Storybook to React's, one to one: ids, titles, names and order, and the names of the args each story starts with. `testing/fixtures.storyParity.ts` lists the args that differ, each with its reason. Another test compares three pages a server sends with what React's sends, which `bun scripts/captureReactGolden.ts` captures and formats once React's package is built. The code each story shows is an application's: it holds nothing of the stories' own, takes from the packages only names their entries export, and says on a private block that it is private. The test reads it from the stories as Storybook compiles them. Every property of a part, a prototype or a block has one description in its types, where the docs tables and an editor both read it, and every exported component introduces itself, ending with the line that imports it. No written page holds a Markdown table, which Storybook would show as a paragraph of pipes. A page drawn in words that name their message holds no English, on a server and once scripts run. The tag of the ten components is not read: the core's reader takes no Svelte file.
- `bun run storybook` and `bun run build:storybook` run the package's Storybook. Each story and each written page is the twin of one of React's, under the same title and id, and teaches the same steps in Svelte.
- `bun run build:storybook && bun run test:keyboard` presses real keys in the built Storybook, in Chromium: the journeys are the core's, shared with React, and this package's own in `testing/keyboard`, which type letters in a column's header menu and reset the filters' form and a quick filter's. Every journey passes, with scripts and with scripting off. The prototypes' stories are among them: each of the twenty-one is walked to every control, forwards and backwards, with its focus in view, and four journeys press the keys of the cards' "Selectable" and "Table or cards", the chart's "Counts beside filters" and the chart with its table's "Default". `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` names another Chromium than Playwright's own.
- `bun run build && bun run build:kit && bun run test:kit` builds the application in `testing/kit` over the package as built, serves it with Node, and drives it in Chromium: the server's page holds the rows of the request's address, a sort and a next page move the address and the rows, Back and Forward restore them, a refresh runs `load` again, and with scripts off a link and the search's GET form still ask the server. The application is no workspace and is never published. SvelteKit 3 is a development dependency of this package alone; the other packages keep their own version.
