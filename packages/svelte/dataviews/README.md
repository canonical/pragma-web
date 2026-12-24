# @canonical/dataviews-svelte

The Svelte 5 bindings for `@canonical/dataviews-core`. The package is private until every part is drawn: so far it draws the root, the table and the pagination, and declares the types of the rest.

The package cannot be imported by its name yet. The root entry names every approved export, drawn or not, so its build imports modules that are not there, and a consumer's build of it fails until the last part is written. Until then a story or a test imports each drawn component from its own folder under `src/lib/pattern`, `createColumns` from `src/lib/columns`, and `getDataViews` and `useDataViewsValue` each from its own file in `src/lib/scope`, whose folder also names `useReset`, declared only. This is the page an application will write once it can:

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
| `DataTableSettingsMenu`, `DataViewsActionBar`, `DataViewsFilters`, `DataViewsQueryBar`, `DataViewsSavedViews`, `DataViewsSearch`, `DataViewsSortPanel`, `useReset` | Declared only: each component has a declaration, `<Name>.svelte.d.ts`, where its `<Name>.svelte` will stand |
| `./virtualization`, `./kit` | Declared only |

## Styles

The parts draw the class names, nesting and state attributes that the shared stylesheets select, and import those sheets as they are, from `@canonical/styles-dataviews`, `@canonical/styles-ds-global` and `@canonical/svelte-ds-global-form`. The package has no stylesheet of its own.

Those sheets assume the design system's global styles, which the page loads. Without them the table cannot be used: its checkboxes have no size and its columns do not line up.

```css
@import url("@canonical/styles");
@import url("@canonical/svelte-ds-global-form/index.css");
```

`@canonical/styles` carries the tokens, the base rules and the `.app` context the table assumes: draw it inside an element with the `.app` class. `@canonical/svelte-ds-global-form/index.css` carries the chrome of the pagination's selects. The sort chevrons and the menu's icon are `@canonical/ds-assets` icons, served at `/icons`.

## Layout

- `src/lib` holds the entries. `pattern` holds the components, each with its private parts in `common`; `columns` and `scope` hold the functions; `reactivity`, `focus` and `common` are private.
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
- `bun run test` runs the core's shared scenarios of the table, the pagination, the root, mixed records and the announcer over a page drawn in Svelte, and the binding's own tests of its wiring, server rendering, hydration and accessibility. A page before scripts run is compiled for a server once, before the tests. One test renders those pages with no `window` and no `document`, as a server does; the others read the server's markup in a document. Two scenarios that also mount the filters form wait for it. The same run holds each entry to its approved list of names, every public name to its `@experimental` tag, and every story to one of React's, by its id. The tag of the ten components is not read: the core's reader takes neither a Svelte file nor a declaration file.
- `bun run storybook` and `bun run build:storybook` run the package's Storybook. Each story is the twin of one of React's, under the same title and id.
- `bun run build:storybook && bun run test:keyboard` presses real keys in the built Storybook, in Chromium: the journeys are the core's, shared with React. Those of stories not drawn yet fail until their parts arrive. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` names another Chromium than Playwright's own.

SvelteKit 3 is not installed here: the types of `./kit` are checked against the core only.
