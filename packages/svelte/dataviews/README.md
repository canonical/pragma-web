# @canonical/dataviews-svelte

The Svelte 5 bindings for `@canonical/dataviews-core`. The package is private until every part is drawn: so far it draws the root, the table, the pagination, the search, the filters and the query bar, and declares the types of the rest.

The package cannot be imported by its name yet. The root entry names every approved export, drawn or not, so its build imports modules that are not there, and a consumer's build of it fails until the last part is written. Until then a story or a test imports each drawn component from its own folder under `src/lib/pattern`, as `DataViewsQueryBar` from `src/lib/pattern/DataViewsQueryBar`, `createColumns` from `src/lib/columns`, and `getDataViews` and `useDataViewsValue` each from its own file in `src/lib/scope`, whose folder also names `useReset`, declared only. This is the page an application will write once it can:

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

## What is drawn

| Name | State |
| --- | --- |
| `DataViews`, `getDataViews`, `useDataViewsValue` | Drawn |
| `DataViewsTable`, `createColumns` and the list's own `Content` | Drawn, less `virtualization`, which the table takes and ignores for now |
| `DataViewsPagination` | Drawn |
| `DataViewsSearch` | Drawn |
| `DataViewsFilters` | Drawn |
| `DataViewsQueryBar` | Drawn, with its quick filters and its narrow sheet |
| `DataTableSettingsMenu`, `DataViewsActionBar`, `DataViewsSavedViews`, `DataViewsSortPanel`, `useReset` | Declared only: each component has a declaration, `<Name>.svelte.d.ts`, where its `<Name>.svelte` will stand |
| `./virtualization`, `./kit` | Declared only |

## Styles

The parts draw the class names, nesting and state attributes that the shared stylesheets select, and import those sheets as they are, from `@canonical/styles-dataviews`, `@canonical/styles-ds-global` and `@canonical/svelte-ds-global-form`. The package has no stylesheet of its own.

Those sheets assume the design system's global styles, which the page loads. Without them the table cannot be used: its checkboxes have no size and its columns do not line up.

The query bar is made of five blocks with sheets of their own: the filter button, the filter options, the query chip, the chips' list and the query input. They stand in `src/lib/component` and `src/lib/group`, work without a provider, and no entry exports them.

```css
@import url("@canonical/styles");
@import url("@canonical/svelte-ds-global-form/index.css");
```

`@canonical/styles` carries the tokens, the base rules and the `.app` context the table assumes: draw it inside an element with the `.app` class. `@canonical/svelte-ds-global-form/index.css` carries the chrome of the pagination's selects and of the inputs in a quick filter's panel. The sort chevrons, the menu's icon, and the query bar's search, close and chevron icons and its spinner are `@canonical/ds-assets` icons, served at `/icons`.

## Prototypes

Four parts are prototypes, each marked `@experimental`: no entry of the package exports them, and each may change or be withdrawn. They stand in `src/lib` beside the parts they will join, and a story or a test imports each from its own folder.

| Prototype | Stands in | Draws |
| --- | --- | --- |
| `RendererSwitch` | `src/lib/common/RendererSwitch` | One of several renderers of a collection, and once scripts run the choice between them |
| `DataViewsCards` | `src/lib/pattern/DataViewsCards` | The records of the page as a list of cards, over the list `createColumns` returned |
| `DataViewsChart` | `src/lib/pattern/DataViewsChart` | One field's facet, as bars or as a range, with its numbers in a table |
| `DataViewsChartWithTable` | `src/lib/pattern/DataViewsChartWithTable` | A chart and the table of its records, behind the switch |

Each of the three renderers takes an optional `provider`, as the table does, and reads the enclosing root without one. `StatusItem`, in `src/lib/common`, is private to the cards and the chart. Each prototype but the chart with its table imports a `styles.css` that stands beside it: the only stylesheets this package holds, provisional until the shared sheets carry their rules.

Their stories are the twins of React's, under React's titles: `patterns/DataViews/Renderers/DataCards`, `DataChart` and `DataChartWithTable`. The switch has no stories of its own, in React either: the cards' "Table or cards" and the chart with its table show it. Seventeen of React's twenty-one stories are drawn. Four wait:

| Story | Waits for |
| --- | --- |
| DataCards, "Sorted and paged" | `DataViewsSortPanel`, which is declared and not drawn |
| DataCards, "REST backed" | A REST endpoint served to the stories, and a story source that reads it |
| DataChart, "Counts REST backed" | The same |
| DataChart, "Range REST backed" | The same |

React's three written pages of these parts, their recipes, have no twin, as the written pages of the drawn parts have none.

### What is missing for production

- A ruling that admits a renderer in React, Lit and Svelte at once, with its public name, its props and its entry. `DataViewsCards`, `DataViewsChart`, `DataViewsChartWithTable` and `RendererSwitch` are the names the prototypes go by here, not approved ones.
- Rows in the design system's graph and an anatomy for each, and then `@implements` on each component, which the prototypes do not carry.
- Shared stylesheets. The sheets of React's cards, chart and switch, and of the design system's Card and Cards group, exist only in React's packages. Until they are shared, the prototypes draw React's class names and keep provisional rules of their own, and the cards stand in for the frame of the design system's card instead of reading it.
- A design for cards, for charts and for the switch, and a segmented control from the design system in place of the switch's buttons.
- The rules of the chart in the core: its ticks, its status, the facets that answer the applied filter and search, and when two facets say the same. They are copied here from React, in `src/lib/pattern/DataViewsChart/common`, and can drift from it.
- Shared scenarios of the core for all four, which every binding passes. The prototypes are proven by this package's own tests and by their stories only.
- A chart that measures its text. The drawings estimate a label's width from its count of characters, and scale their text with their width.
- For the cards: virtualization, an image and a menu on a card, columns hidden and ordered as a table's settings do, and a keyboard walk.
- For the switch: its choice kept in the address or in a saved view. It is held only while the switch is mounted.
- The words of a refusal. The list's own `Content` used outside the cards or the table of its list says "table", whichever refuses it.
- The chart with its table over a provider of its own is a root of its own, so a provider that is no provider is refused in the root's name, `DataViews`.
- The package's build. `svelte-package` builds every file under `src/lib`, so the prototypes are built although no entry reaches them; one test walks the imports of every entry to show that none does.
- Keyboard walks of the three renderers and the switch, and a trial in Firefox and WebKit. The stories were opened in Chromium only.
- The four stories that wait, above.

## Layout

- `src/lib` holds the entries. `pattern` holds the components, each with its private parts in `common`; `columns` and `scope` hold the functions; `component` and `group` hold the query bar's blocks, which are private, as `reactivity`, `focus` and `common` are.
- `src/examples` holds what the types accept, and in `RefusedCells.svelte` and `refused.test-d.ts` what they refuse.
- `src/storybook` holds what the stories share.
- `src/testing/integration` holds the tests, and `testing` what they read: the page of a shared scenario, the fixtures, and the pages compiled for a server.

| Entry | Holds |
| --- | --- |
| `.` | The root, its parts, `createColumns` and what reads the root |
| `./virtualization` | `virtualizeRows` |
| `./kit` | The adapters for SvelteKit 3, an optional peer that no other entry needs |

## Checks

- `bun run build` builds the package with `svelte-package`.
- `bun run check` formats, compiles the types and every example, and checks the package's structure with `webarchitect package-svelte`. The accepted examples compile, and each refused one fails without its `@ts-expect-error`.
- `bun run test` runs the core's shared scenarios of the table, the pagination, the search, the filters, the query bar, the root, mixed records and the announcer over a page drawn in Svelte, and the binding's own tests of its wiring, server rendering, hydration and accessibility. The scenarios of the parts not drawn yet, the sort panel, the settings menu, the saved views and the action bar, are not run. A page before scripts run is compiled for a server once, before the tests. One test renders those pages with no `window` and no `document`, as a server does; the others read the server's markup in a document. The same run holds each entry to its approved list of names, every public name to its `@experimental` tag, and every story to one of React's, by its id. The tag of the ten components is not read: the core's reader takes neither a Svelte file nor a declaration file.
- `bun run storybook` and `bun run build:storybook` run the package's Storybook. Each story is the twin of one of React's, under the same title and id.
- `bun run build:storybook && bun run test:keyboard` presses real keys in the built Storybook, in Chromium: the journeys are the core's, shared with React. The journeys of the table, the filters, the query bar, wide, narrow, with quick filters and without scripts, and the query input pass. Those of stories not drawn yet fail until their parts arrive: the settings menu, the sort panel, the query bar's story with rows selected, which mounts the action bar, and the pages of the data sources, the composition and the renderers other than the table. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` names another Chromium than Playwright's own.

SvelteKit 3 is not installed here: the types of `./kit` are checked against the core only.
