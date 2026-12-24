# @canonical/dataviews-lit

The Lit bindings for `@canonical/dataviews-core`: custom elements that draw DataViews, and the controllers an application's own elements read a root with. The package is private while the binding is being drawn. Six elements are drawn so far: the root, the table, the pagination, the search, the filters and the query bar. The other entries hold their types, and gain their element as it is drawn.

```ts
import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { createColumns } from "@canonical/dataviews-lit";
// An element is registered, and its tag typed, by importing its entry.
import "@canonical/dataviews-lit/DataViews";
import "@canonical/dataviews-lit/DataViewsPagination";
import "@canonical/dataviews-lit/DataViewsTable";
import { html } from "lit";
import { machineCollection, machines } from "./machines.js";

// At module scope: a new list on every render would draw the table again.
const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name", rowHeader: true, sortable: true }, { field: "status" }],
});

// Built once: the root observes it, which starts its source.
const provider = createDataViewsProvider({
  collection: machineCollection,
  source: createArraySource({ rows: machines, collection: machineCollection }),
});

export const page = html`<ds-data-views .provider=${provider}>
  <ds-data-views-table label="Machines" .columns=${columns}></ds-data-views-table>
  <ds-data-views-pagination></ds-data-views-pagination>
</ds-data-views>`;
```

## Entries

| Entry | Holds | Drawn |
| --- | --- | --- |
| `.` | `createColumns`, `DataViewsController`, `DataViewsValueController`, `DataViewsResetController`, `observe` and every type; it registers no element and types no tag | yes |
| `./DataViews` | `ds-data-views`, the root: one provider and its words in reach of the parts inside it, and one live region | yes |
| `./DataViewsTable` | `ds-data-views-table`, with its headings, their menus, the handles on their edges, and its rows | yes |
| `./DataViewsPagination` | `ds-data-views-pagination` | yes |
| `./DataViewsFilters` | `ds-data-views-filters`, one control per field and operator the source can filter by, in one form | yes |
| `./DataViewsQueryBar` | `ds-data-views-query-bar`, the search and the filters as one line of editable clauses, with its quick filters and, where it is narrow, its sheet, all in one shadow root | yes |
| `./DataViewsSearch` | `ds-data-views-search`, one input over the fields the source searches | yes |
| `./server` | `connectDataViews`, which needs the optional peer `@lit-labs/ssr` | yes |
| `./<Name>` of the four other elements, `./virtualization` | Their types | not yet |

Importing an element's entry registers its tag and types it, and the entry's default export is the class. An entry that is not drawn yet has no module to load: its `exports` condition is `types` alone, and it gains `import` with its element.

## What the page loads

Each element draws in a shadow root, with the shared stylesheets of `@canonical/styles-dataviews` and of the design-system parts it draws compiled into its static styles: no stylesheet of this package is loaded by the page. A token declared on `:root` matches nothing inside a shadow root, and is inherited from the page. So the page loads the design system's tokens, and the sheets of the parts that declare tokens of their own there:

```css
@import url("@canonical/styles");
@import url("@canonical/styles-ds-global/component/Button/styles.css");
@import url("@canonical/styles-ds-global/component/Icon/styles.css");
@import url("@canonical/styles-ds-global-form/frame.css");
```

The icons are `@canonical/ds-assets`', which the page serves at `/icons`. The query bar's sheet is a modal dialog inside the bar's shadow root, where no rule of the page's reaches it: while it is open the bar itself keeps the page from scrolling, on the page's root element, and puts back what the page had as it closes. A component's own token is declared on the inner root, so a value the page sets on the element for one is overridden inside: semantic tokens and `::part` are the two ways in. The table's part is `table`, and any part a cell names.

## Before scripts run

A server draws the elements with `@lit-labs/ssr`, each with its declarative shadow root. Call `connectDataViews()` from `./server` once, at start-up, so that each element finds its root there: it gives each Lit element the shadow root it has in a browser, and connects none. Over an address, sorting, paging, searching and filtering are then links and GET forms, which work with no script.

In the browser, load `@lit-labs/ssr-client/lit-element-hydrate-support.js` before anything that loads Lit, then the elements' entries. Each element draws once as the server did, then scripts take over: links give way to buttons, and what waited for scripts is enabled.

A server's element has its markup and none of its properties: a provider, a table's `columns` and any other property set by script are the page's to hand over. Two ways do it.

- The server's markup carries `defer-hydration` on each element: the page writes it on those in its own markup, and `@lit-labs/ssr` writes it itself on an element drawn inside another's shadow root. The page then hydrates its own template over the same container with `hydrate` from `@lit-labs/ssr-client`: the same template the server rendered, which sets each `.provider`, `.columns` and the like, after which the page removes the attribute from the elements it wrote it on. An element starts only once the attribute is gone, with every property in place.

  ```ts
  import "@lit-labs/ssr-client/lit-element-hydrate-support.js";
  import { hydrate } from "@lit-labs/ssr-client";

  const { renderPage } = await import("./page.js");
  const container = document.querySelector("main");
  hydrate(renderPage(provider), container);
  for (const element of container.querySelectorAll("[defer-hydration]")) {
    element.removeAttribute("defer-hydration");
  }
  ```

- Or the page sets the properties itself, element by element, and removes the attribute where the server wrote one.

Either way the order between elements is free. An element whose provider, or whose table's `columns`, has not arrived waits: it draws nothing, hydrates nothing and leaves the server's markup as it is, and takes over as the property is set. A part inside a `ds-data-views` waits the same way for the root's provider. The first drawing must be the server's, so hand over the very provider state the server rendered from: the same address, and rows the source already holds.

## In the sources

- `src/lib/elements/<Name>` holds one element: its class, its types, the one stylesheet written here (`styles.css`, the element's `:host` rule), its stories, and in `common/` the private parts it draws.
- `src/lib/common` holds what the elements share and nothing an application imports: the root's context, the base elements, the controllers over the core's machines, the private menu, the filters form that several elements draw, and `styles/constants.ts`, the one module that imports each shared stylesheet, as text, and compiles it once.
- `src/examples` holds what the types accept, and in `refused.test-d.ts` what they refuse. `unregistered/tags.ts` is checked in a program of its own, which holds the root and no element's entry: a tag is typed only once its entry is imported. The examples import the package by its name, which `tsconfig.json` maps to the sources.
- `src/storybook` holds what the stories share, `src/testing/integration` the tests of the package as a whole, and `testing` what the tests read: `mountScenario` mounts the page a shared scenario asks for, from a real server render where it asks for one.

## Checks

- `bun run build` writes `dist/esm`, one module for each source file, with Lit and the core left to the application, and `dist/types`.
- `bun run check` formats, compiles the sources and every example, where each refused example fails without its `@ts-expect-error`, and runs `webarchitect library`.
- `bun run test` runs two projects. `server` runs the `*.ssr.test.ts` files in Node, with Lit's build for a server. `page` runs the others in a DOM, with Lit's build for a browser, and the shared scenarios of the parts drawn: a page that asks for an element which is not drawn yet is skipped by name.
- `bun run storybook` and `bun run build:storybook` run the package's Storybook. Its stories carry the ids of React's, which a test holds them to.
