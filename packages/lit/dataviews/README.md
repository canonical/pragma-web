# @canonical/dataviews-lit

The Lit bindings for `@canonical/dataviews-core`: custom elements that draw DataViews, and the controllers an application's own elements read a root with. The package is private while the binding is being finished. Every approved entry has its module: the root and nine parts as elements, the server's entry, and the table's virtualization.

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

| Entry | Holds |
| --- | --- |
| `.` | `createColumns`, `DataViewsController`, `DataViewsValueController`, `DataViewsResetController`, `observe`, and the types of the columns, of each element and of its properties; it registers no element and types no tag. The types of virtualization come from `./virtualization` |
| `./DataViews` | `ds-data-views`, the root: one provider and its words in reach of the parts inside it, and one live region |
| `./DataViewsTable` | `ds-data-views-table`, with its headings, their menus, the handles on their edges, and its rows |
| `./DataViewsPagination` | `ds-data-views-pagination` |
| `./DataViewsFilters` | `ds-data-views-filters`, one control per field and operator the source can filter by, in one form |
| `./DataViewsQueryBar` | `ds-data-views-query-bar`, the search and the filters as one line of editable clauses, with its quick filters and, where it is narrow, its sheet, all in one shadow root |
| `./DataViewsSearch` | `ds-data-views-search`, one input over the fields the source searches |
| `./DataViewsSortPanel` | `ds-data-views-sort-panel`, every term the rows are ordered by, each moved or removed |
| `./DataViewsSavedViews` | `ds-data-views-saved-views`, the select of the views kept, its buttons and the dialogs they open, in one shadow root |
| `./DataViewsActionBar` | `ds-data-views-action-bar`, over a selection: its count, the page's actions in the slot `actions`, and what the page puts in the slot `indicator` in place of the count |
| `./DataTableSettingsMenu` | `ds-data-table-settings-menu`, which a table with `settings` draws in its header: the page imports the entry and never writes the tag |
| `./server` | `connectDataViews`, which needs the optional peer `@lit-labs/ssr` |
| `./virtualization` | `virtualizeRows`, for a table that mounts only the rows near its viewport; it registers no element, and a table that is never given it never ships it |

Importing an element's entry registers its tag and types it, and the entry's default export is the class.

A table with the `settings` attribute, and an `id` its settings are kept under, draws the settings menu itself: until the page has imported `./DataTableSettingsMenu` the cell is empty, and it fills as the entry loads. A table given `.virtualization=${virtualizeRows({ estimatedRowHeight: 24 })}` is its own scroll viewport, no taller than the screen; the page caps it on the table's part, `ds-data-views-table::part(table)`.

What the page puts in a slot of the action bar is the page's own markup, styled by the page's own sheets. A server does not see what a slot holds: on a page a server draws over a selection, `hide-count` beside an indicator of the page's leaves the bar's own count out.

## What the page loads

Each element draws in a shadow root, with the shared stylesheets of `@canonical/styles-dataviews` and of the design-system parts it draws compiled into its static styles: no stylesheet of this package is loaded by the page. A token declared on `:root` matches nothing inside a shadow root, and is inherited from the page. So the page loads the design system's tokens, and the sheets of the parts that declare tokens of their own there:

```css
@import url("@canonical/styles");
@import url("@canonical/styles-ds-global/component/Button/styles.css");
@import url("@canonical/styles-ds-global/component/Icon/styles.css");
@import url("@canonical/styles-ds-global/component/Tooltip/styles.css");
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

  // The page's own module, loaded after the support because it loads Lit: the
  // template the server rendered, and a provider in the state it had there.
  const { provider, renderPage } = await import("./page.js");
  const container = document.querySelector("main");
  if (container === null) {
    throw new Error("the server's page has no main element");
  }
  hydrate(renderPage(provider), container);
  for (const element of container.querySelectorAll("[defer-hydration]")) {
    element.removeAttribute("defer-hydration");
  }
  ```

- Or the page sets the properties itself, element by element, and removes the attribute where the server wrote one.

Either way the order between elements is free. Elements started in the same task take the page over together: the provider is observed, which rewrites an address that carries a table's arrangement, only once each of them has drawn as the server did. What a reader typed, ticked or chose in a server's form before scripts ran is given back to its control then, and applies as an edit made now does. A date or a number left half typed has no value to give back, and gives way to the one that applies, where one does. The query bar's Filters disclosure is the exception: it goes once scripts run, and what was entered in it and not sent goes with it. An element whose provider, or whose table's `columns`, has not arrived waits: it draws nothing, hydrates nothing and leaves the server's markup as it is, and takes over as the property is set. A part inside a `ds-data-views` waits the same way for the root's provider. The first drawing must be the server's, so hand over the very provider state the server rendered from: the same address, and rows the source already holds.

## Prototypes

Four elements are prototypes, each marked `@experimental`: no entry of the package exports or registers them, and each may change or be withdrawn. They stand in `src/lib/elements` beside the parts they will join, laid out as a drawn element is, and a story or a test registers each by importing its own folder.

| Prototype | Tag | Stands in | Draws |
| --- | --- | --- | --- |
| `RendererSwitch` | `ds-renderer-switch` | `src/lib/elements/RendererSwitch` | One of several renderers of a collection, in its shadow root, and once scripts run the choice between them |
| `DataViewsCards` | `ds-data-views-cards` | `src/lib/elements/DataViewsCards` | The records of the page as a list of cards, over the list `createColumns` returned |
| `DataViewsChart` | `ds-data-views-chart` | `src/lib/elements/DataViewsChart` | One field's facet, as bars or as a range, with its numbers in a table |
| `DataViewsChartWithTable` | `ds-data-views-chart-with-table` | `src/lib/elements/DataViewsChartWithTable` | A chart and the table of its records, behind the switch |

Each of the three renderers takes an optional `provider`, as the table does, and reads the enclosing root without one. The switch takes none: it speaks the words of the root around it, or the `messages` it is given, with which it needs no root. The cards name the column that heads a card with `titleColumn`, attribute `title-column`, since an element's own `title` is the platform's tooltip. `renderStatusItem`, in `src/lib/common/templates`, is private to the cards and the chart. Each prototype but the chart with its table compiles a `provisional.css` that stands beside its `styles.css`: rules against React's class names, provisional until the shared sheets carry them, which `common/styles/constants.ts` does not import.

Their stories are the twins of React's, under React's titles: `patterns/DataViews/Renderers/DataCards`, `DataChart` and `DataChartWithTable`. The switch has no stories of its own, in React either: the cards' "Table or cards" and the chart with its table show it. Each title has React's written page of recipes too, which says that the part is a prototype.

### What is missing for production

- A ruling that admits a renderer in React, Lit and Svelte at once, with its public name, its properties, its tag and its entry. `DataViewsCards`, `DataViewsChart`, `DataViewsChartWithTable` and `RendererSwitch`, their tags and `titleColumn` are the names the prototypes go by here, not approved ones.
- Rows in the design system's graph and an anatomy for each, and then `@implements` on each class, which the prototypes do not carry.
- Shared stylesheets. The sheets of React's cards, chart and switch, and of the design system's Card and Cards group, exist only in React's packages. Until they are shared, the prototypes draw React's class names and keep provisional rules of their own, and the cards stand in for the frame of the design system's card and for the grid of its group, which no class of the page reaches inside a shadow root.
- A design for cards, for charts and for the switch, and a segmented control from the design system in place of the switch's buttons. The switch draws its own toggle in the shared button's classes, since the button the drawn elements share has no pressed state.
- The rules of the chart in the core: its ticks, its status, how it spells a count, the facets that answer the applied filter and search, and when two facets say the same. They are copied here from React, in `src/lib/elements/DataViewsChart/common`, and can drift from it.
- One rule for a column's value. The cards draw it with a copy of the table cell's rule, in `src/lib/elements/DataViewsCards/common/renderFieldValue.ts`, so that nothing an entry reaches was changed for them.
- Shared scenarios of the core for all four, which every binding passes. The prototypes are proven by this package's own tests and by their stories only: a server draws each with its declarative shadow root, scripts take over that markup with a first drawing equal to the server's, a selection made on a card shows in a table over the same provider, and no accessibility rule a machine checks is broken before scripts or after.
- A chart that measures its text. The drawings estimate a label's width from its count of characters, and scale their text with their width.
- For the cards: virtualization, an image and a menu on a card, and columns hidden and ordered as a table's settings do.
- For the switch: its choice kept in the address or in a saved view. It is held only while the switch is in the page. A renderer is drawn in the switch's shadow root, so markup that is no element of its own finds none of the page's rules there. Outside a root and without `messages` it waits, where React's and Svelte's speak English, and what it then says names a provider it does not take.
- The package's build. `tsc` writes the prototypes' declarations into `dist/types`, though no entry reaches them and `vite` builds none of their modules; one test walks the imports of every entry to show that none does. In this package's own type check, the alias that reads `@canonical/dataviews-lit/<Name>` from the sources resolves a prototype's folder too.
- Keyboard walks beyond the core's, which pass in Chromium: it walks the cards' checkboxes, both choices of the switch, the chart's counts beside the filters, and every control of each story, and nothing else of the renderers, and none without scripts. And Firefox and WebKit in the package's own run, which covers Chromium alone: outside it, all 25 walks passed in WebKit 26.5 too, and in Firefox 151 once adapted to headless Firefox, where a Tab past the last control moves nowhere.

## In the sources

- `src/lib/elements/<Name>` holds one element: its class, its types, the one stylesheet written here (`styles.css`, the element's `:host` rule), its stories, and in `common/` the private parts it draws.
- `src/lib/common` holds what the elements share and nothing an application imports: the root's context, the base elements, the controllers over the core's machines, the private menu, the filters form that several elements draw, and `styles/constants.ts`, the one module that imports each shared stylesheet, as text, and compiles it once.
- `src/examples` holds what the types accept, and in `refused.test-d.ts` what they refuse. `unregistered/tags.ts` is checked in a program of its own, which holds the root and no element's entry: a tag is typed only once its entry is imported. The examples import the package by its name, which `tsconfig.json` maps to the sources.
- `src/docs` holds the documentation's stories and pages: the welcome and a first page, the guides (the composition, the recipes, the page without JavaScript, and a renderer of one's own, with the elements it builds, tagged `docs-`), the messages, and the REST and GraphQL data sources over mock endpoints. Nothing there is exported.
- `src/storybook` holds what the stories share, `src/testing/integration` the tests of the package as a whole, and `testing` what the tests read: `mountScenario` mounts the page a shared scenario asks for, from a real server render where it asks for one.

## Checks

- `bun run build` writes `dist/esm`, one module for each source file, with Lit, the core and the design system's helpers imported by their names, and `dist/types`.
- `bun run check` checks the formatting and writes nothing (`bun run check:fix` writes it), compiles the sources and every example, where each refused example fails without its `@ts-expect-error`, and runs `webarchitect library`.
- `bun run test` runs three projects. `server` runs the `*.ssr.test.ts` files in Node, with Lit's build for a server. `stories` runs the `*.stories.test.ts` files, which load the story modules and draw none, each file with modules of its own. `page` runs the others in a DOM, with Lit's build for a browser, and every shared scenario, none skipped.
- Storybook generates an element's docs table from its source: the words of a property are the comment on its class member, those of a slot, a part and the host's `id` its class's `@slot`, `@csspart` and `@attr`, and the comment in `types.ts`, which an editor shows, says the same. A block that is a function has its table written in its stories. Tests hold both, and that a story shows code an application can paste.
- `bun run storybook` and `bun run build:storybook` run the package's Storybook. Its stories and pages are React's, one to one, and a test compares the two indexes: ids, titles, names and order, and the names of the args each story starts with. `testing/fixtures.storyParity.ts` lists the args that differ, each with its reason. Another test compares three pages a server sends with what React's sends, which `bun scripts/captureReactGolden.ts` captures once React's package is built.
- `bun run test:keyboard` runs the core's keyboard walks in Chromium against the built Storybook: `bun run build:storybook` first. A Chromium other than Playwright's own is used when `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` names one. The `chromium` project holds the walks of every part drawn here, a server's page in a story's frame included, and those over the prototypes: the walks of the cards' checkboxes, of the choice between table and cards, of the chart's counts beside the filters and of the choice between a chart and its table, and the walk that reaches every control of each of their stories. The walks of the `js-off` project read a server's page with scripting off: a story draws it in a browser with scripts, and one without opens it. Over an address, which the walk chooses and the preview's `query` parameter names, they follow its links, submit its forms, open and close its sheet and move among its controls. In memory there is no address to name: they check that the controls show the query, that the sheet and a quick filter's panel open, and that nothing can be submitted or followed. The story draws a page no build drew in a Worker, with Lit's build for a server, and holds it for such a browser beside its frame, in a `noscript`.
- The same command runs the `frames` project, the package's own: Storybook's accessibility addon looks inside no frame, so this opens every story, finds those that draw a server's page in one, and checks each such page by itself against WCAG 2.1 A and AA, with scripting on or off as the frame has it. It also walks the filters, the table and the pagination with Tab in a short window, where the pagination, whose element is what sticks, stays beneath the rows and hides no control that has focus, and moves in an open menu: by the letters typed, in a column's header menu to the item whose words begin with them, in the settings menu nowhere, and by Page Up and Page Down, ten entries on. And it resets the filters' form and a quick filter's, by a button and by a script, after which their fields show what applies. `bun run test:keyboard --project=frames` runs it alone.
