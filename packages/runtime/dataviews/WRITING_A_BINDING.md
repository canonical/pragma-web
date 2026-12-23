# Writing a binding

A binding draws DataViews in one framework. The core decides what each part shows, what a press or a key does, where focus goes next and what is said. The binding makes the elements, tells the core what the reader did, and does what needs the page.

This page is for whoever writes one. The types hold the detail, and each section links to them. The React binding, `@canonical/dataviews-react`, is an example of every point. Saved views and virtualized tables are not covered here.

## What the core gives you

| Import from | For |
| --- | --- |
| `@canonical/dataviews-core/bindings` | The machines, and the functions that read what no machine holds |
| `@canonical/dataviews-core/focus` | Moving focus and following it: the only entry that reads the DOM |
| `@canonical/dataviews-core/testing` | The shared scenarios and the test doubles |

A **machine** holds one part: a `state` to draw, `observe()`, `update()`, and the commands that move it. [`Machine`](src/lib/machine/types.ts) states the rules all of them keep. Read it first.

| Part | Machine | Types |
| --- | --- | --- |
| Query bar | `createQueryBar` | [`QueryBar`](src/lib/queryBar/types.ts) |
| Narrow query bar's sheet | `createQueryBarSheet` | [`QueryBarSheet`](src/lib/queryBarSheet/types.ts) |
| Quick filters | `createQuickFilters` | [`QuickFilters`](src/lib/quickFilters/types.ts) |
| Filters form | `createFilters` | [`Filters`](src/lib/filtersForm/types.ts) |
| Sort panel | `createSortPanel` | [`SortPanel`](src/lib/table/types.ts) |
| Table headings | `createSortControls` | [`SortControls`](src/lib/table/types.ts) |
| Table columns | `createColumnControls` | [`ColumnControls`](src/lib/table/types.ts) |

Three more hold state and are not machines: `createFilterInputs` ([`FilterInputs`](src/lib/filter/types.ts)), `createAnnouncer` ([`Announcer`](src/lib/announcer/types.ts)) and `createColumnResize` ([`ColumnResize`](src/lib/table/types.ts)).

## The root

The root is what the application mounts around its parts. For each one:

1. Check the provider with `isDataViewsProvider`, and throw where it fails.
2. Resolve the words with `resolveMessages`, and the names of the data with `resolveLabels`.
3. Create the filter records with `createFilterInputs`, one set for each root.
4. Create the announcer, and draw its live region.
5. Hand all of it to the parts. Every machine is built from the same [`BindingContext`](src/lib/machine/types.ts).

A table or a pagination bar given a `provider` of its own is its own root: its own words, its own announcer, and it observes that provider itself.

## What to observe

Creating anything subscribes to nothing, so a render that is thrown away and a server render leave nothing behind. On mount, call `observe()` on:

- the provider, for each root;
- the filter records, for each root;
- the announcer, for each live region;
- each machine, for each part;
- the row channels of a table, from `createRowScopes`.

Each answers with the function that stops it: call that on unmount. The provider and the machines count their observers, so observing twice costs nothing.

The order between them is free, because each reads what it missed as it starts. Three things are not free:

- **The announcer comes first where a part may speak as it mounts.** It says nothing while nobody observes it.
- **The first drawing over a server's page comes before `observe()`.** Observing a machine takes its links away, and the first drawing must match the server's. See [Before scripts run](#before-scripts-run).
- **The filter records are observed wherever the filters form is.** Without that the form stands still as the query changes, and nothing says so.

New words, names or configuration go to `update()`, before the browser paints. A machine belongs to one provider: create another when the provider changes.

## What to draw

Read `state.get()`, and draw again when `state.subscribe` calls. What did not change keeps its identity, so compare by identity and redraw only the clause, option or heading that differs.

- **Draw what the state lists, in its order.** Kinds and statuses are closed sets, so a `switch` over them is complete.
- **Give every control its id as `data-control`.** The query bar's own entry has `ENTRY_ID`. The focus functions find controls by this attribute, in shadow roots too. Panels and groups that focus can fall back to carry theirs (`panelId`, `groupId`), and take focus from code.
- **Show the words as they are.** Labels, counts, faults and refusals arrive ready to show. Text the types describe as "for a status region" goes in one that is there before the text is.
- **Keep the elements that stay.** A heading or a chip rebuilt on each change loses the focus it had.

What no machine holds is read with a function. Read it again when what it reads from moves:

| Shown | Read with | Again when |
| --- | --- | --- |
| Pagination bar | `readPagination` | the query, the result or `watchDestinations` moves |
| The table's status | `resolveDisplayStatus`, `describeStatus` | the query or the result moves |
| The body's rows | `listDisplayEntries` | the rows or the status move |
| "Select all" | `readPageSelection` | the selection or the page moves |
| Column widths | `resolveTableGeometry` | the layout, the interaction or a measure moves |

Search and the action bar need neither: they read and command `provider.store` directly.

## What to report back

Tell the machine what the reader did, by the control's id. It works out the rest, and publishes once for each command.

| The reader | Tell |
| --- | --- |
| presses a control | `choose`, or the command the type names: `edit`, `remove`, `clear`, `merge`, `change` |
| types | `type(id, text)`, at each change |
| presses a key | `press(id, readKeyPress(event, field))`, for the query bar, its sheet and the quick filters |
| moves focus onto a control, or away | `arrive(id)`, `leave()` |
| points at a suggestion, or leaves the list | `highlight(id)`, `highlight(null)` |
| opens or closes "More filters" | `setMoreOpen(open)` |
| submits the filters form | `submit()` |
| opens or closes the narrow bar's sheet | `setOpen(open)` |

- **Keys.** Where `press` answers true, the machine took the key: prevent its default. `readKeyPress` does not know which way the text runs: add `direction` for the query bar.
- **Typed values.** A native date or number field that holds a part of a value reads as empty. Pass `false` as the third argument of `type`, in the filters form and the quick filters, or it counts as an emptied field.
- **The narrow bar's sheet.** It is built with the bar, as `{ bar }`, and shows the bar's clauses. "Add filter" goes by `startWalk`, `goBack`, `choose(id)`, `type(text)` and `add`, and its keys by `press`. Where the dialog asks to close, call `cancel()`: when it answers true, keep the dialog open. Put `filtersId` as `data-control` on what holds the filters form.
- **When text applies.** In the filters form and the search, as it is typed. In a quick filter, on Enter or on leaving. In the query bar, once a clause is complete, on Enter or on leaving. The machines decide this from what you report, so report every change as it happens.
- **Links and forms.** Pagination keeps its links once scripts run. A click on one that `isPlainClick` accepts is yours to handle in place, and any other belongs to the browser. A form's own submission is cancelled.

### Focus

`watchFocus` listens to a part and calls `arrive` and `leave`. Use it rather than your own listeners: it waits for a press to land, follows focus through shadow roots, and says nothing when only the window lost focus. [`WatchFocusOptions`](src/lib/focus/types.ts) says which moment each part needs:

- the query bar, its sheet and the sort panel: the default;
- the quick filters and the filters form: `atOnce`.

A query bar with quick filters in it needs two reports more, both in the event that moves focus:

- from the bar to a quick filter: tell the bar `leave()`;
- from a quick filter to a chip: tell the bar `arrive(id)` before the quick filters hear that focus left. What was typed then applies, and can remove that very chip.

## What only the binding can do

**Move focus where asked.** A state with `focus` other than null asks for it. Once that state is drawn, call `moveFocus(part, focus)` and then the machine's `focused()`, whether or not focus moved. For the table's columns, pass `onlyIfLost`: focus moves only where hiding a column lost it.

**Announce.** Draw the announcer's `state` in a polite live region that is on the page, empty, before it speaks. Add each announcement as a new element, and let the others stand. A modal dialog makes the page's region inert: give it a region of its own, with `latestOnly`, and hand that announcer to the machine with `update` while the dialog is open. What a status region already says in its place is not announced again.

**Measure.**

- The table: its content width, and the width of the cells beside the columns, for `resolveTableGeometry`. Until then it answers with the declared tracks, which a server draws too.
- A column's edge: its width, its bounds and the direction of the text, as [`ColumnResizeConfig`](src/lib/table/types.ts) asks. The binding also listens for the pointer while the state is "dragging" or "placing".
- The suggestions and the panels: their place on the page.

**Keep focus in the entry.** A press on a suggestion must not take focus from the field it hangs under: prevent the default of its `mousedown`.

**Keep a table reachable.** A table that scrolls is a tab stop itself while nothing in it is one. `watchTabStops` tells which holds.

**Open and close panels.** A quick filter's panel is a popover of the binding's. Escape is never taken by the machine there, so the popover still closes.

**Hand focus back.** When the action bar leaves with focus inside it, focus returns to where it came from.

## Before scripts run

A server draws the same parts, with nothing observed. Whether they can work there depends on the address: `hasDestinations(provider)` says whether the navigation adapter spells one.

- **Links.** A control whose `href` is not null is drawn as a link. The sort and the columns say it once for all, with `linked` and `spellHref`. After `observe()` a machine's links are all null, and the control is a button.
- **Forms.** The search, the filters form and the quick filters' panels are GET forms. Give each input the `name` its state holds, add the hidden fields it lists (`hidden`, or `listHiddenFields` for a form without a machine), and draw a submit button.
- **Without an address,** draw the controls and leave out links, `name` and `method`. They wait for scripts.

When scripts take over:

- draw once as the server did, then observe;
- keep focus: a reader on a link that becomes a button must land on that button;
- keep what the reader did meanwhile: tell the machine of text typed in the query bar's entry with `type`, and of "More filters" opened with `setMoreOpen`.

A part created after that has no server's page to match. Observe its machine before its first drawing, or that drawing shows links for a moment. A binding that must create it in a render can observe it and stop at once: the machine then knows, and nothing is left listening.

## The scenarios to pass

`listScenarios()` answers every shared scenario: what a reader finds and does, said by role and name, and what must then hold. A binding passes when all of them do; `listScenarios(["QueryBar"])` answers those of one part, to start with.

Write one function that mounts the page a scenario asks for and answers with a [`ScenarioDriver`](testing/scenarios/types.ts), which reaches that page. `createPageDriver` makes one of any page: hand it the container, and how your framework draws and hydrates ([`DrivenPage`](testing/scenarios/driver/types.ts)). Install `installLayoutStandIn` while the page is mounted, since jsdom lays nothing out. Then:

```ts
import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import mountScenario from "./mountScenario.js";

describe("the shared scenarios", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.each(listScenarios())("$id $title", async ({ run }) => {
    installFakeClock("every");
    await run(mountScenario);
  });
});
```

- `scripts: false` asks for the server's page, and `hydrate` starts the scripts over it. It must throw where the two differ, in an attribute too.
- Each step of the driver draws what it changed before it returns.
- A provider the binding refuses must fail the mount.

The scenarios run without a browser. The walks in [`testing/keyboard`](testing/keyboard) press real keys in a built Storybook, and run for every binding whose stories carry the same ids as React's.
