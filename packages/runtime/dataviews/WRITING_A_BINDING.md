# Writing a binding

A binding draws DataViews in one framework. The core decides what each part shows, what a press or a key does, where focus goes next and what is said. The binding makes the elements, tells the core what the reader did, and does what needs the page.

This page is for whoever writes one. The types hold the detail, and each section links to them. The React binding, `@canonical/dataviews-react`, is an example of every point.

## What the core gives you

| Import from | For |
| --- | --- |
| `@canonical/dataviews-core/bindings` | The machines, and the functions that read what no machine holds |
| `@canonical/dataviews-core/focus` | Moving focus and following it: the only entry that reads the DOM |
| `@canonical/dataviews-core/virtualization` | A long table's rows, which only such a table loads |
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
| Saved views | `createViewControls` | [`ViewControls`](src/lib/viewControls/types.ts) |

Four more hold state and are not machines: `createVirtualRows` ([`VirtualRows`](src/lib/virtualization/types.ts)), `createFilterInputs` ([`FilterInputs`](src/lib/filter/types.ts)), `createAnnouncer` ([`Announcer`](src/lib/announcer/types.ts)) and `createColumnResize` ([`ColumnResize`](src/lib/table/types.ts)).

## The root

The root is what the application mounts around its parts. For each one:

1. Check the provider with `isDataViewsProvider`, and throw where it fails. The check is by identity, so hold the provider itself: a reactive copy, such as Svelte's `$state` makes, fails it. A provider that has not arrived yet is not a failure: draw nothing and wait, as an element does whose property is set later.
2. Resolve the words with `resolveMessages`, and the names of the data with `resolveLabels`.
3. Create the filter records with `createFilterInputs`, one set for each root.
4. Create the announcer, and draw its live region.
5. Hand all of it to the parts. Every machine is built from the same [`BindingContext`](src/lib/machine/types.ts).

Hold the provider as [`AnyDataViewsProvider`](src/lib/provider/types.ts): every provider is one, and the machines and the functions of `./bindings` take it as it is. Where an application asks for its records by their collection, as React's `useDataViews(collection)` does, `narrowProvider` hands the provider back in that collection's types, and throws for another collection.

A table or a pagination bar given a `provider` of its own is its own root: its own words, its own announcer, and it observes that provider itself.

## What to observe

Creating anything subscribes to nothing, so a render that is thrown away and a server render leave nothing behind. On mount, call `observe()` on:

- the provider, for each root;
- the filter records, for each root;
- the announcer, for each live region;
- each machine, for each part;
- the row channels of a table, from `createRowScopes`.

Each answers with the function that stops it: call that on unmount. The provider and the machines count their observers, so observing twice costs nothing. The filter records and the row channels do not: observe those once.

The order between them is free, because each reads what it missed as it starts. Three things are not free:

- **The announcer comes first where a part may speak as it mounts.** It says nothing while nobody observes it. Where a framework runs the children's effects before their parent's, start it earlier than they run: in a layout effect in React, in `$effect.pre` in Svelte.
- **The first drawing over a server's page comes before `observe()`.** Observing a machine takes its links away, and the first drawing must match the server's. A hook that runs before anything is drawn, such as Lit's `connectedCallback`, is too early there. See [Before scripts run](#before-scripts-run).
- **The filter records are observed wherever the filters form is.** Without that the form stands still as the query changes, and nothing says so.

New words, names or configuration go to `update()`, before the browser paints. It can publish at once, so call it before a drawing or right after one, not during it. A machine belongs to one provider: create another when the provider changes.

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
| A cell | `readApplicability`, then `spellFieldValue` where the column draws none of its own | the row's channel moves |
| A row's name | `readRowName` | the same |
| Column widths | `resolveTableGeometry` | the layout, the interaction or a measure moves |

Your `createColumns` hands its list to `declareColumns`, which checks it and freezes it. What your binding hangs on the list, such as a component that draws one of its cells, goes in as the third argument, and is on the list before it is frozen. The table calls `assertColumnsOver` before it draws: it throws for a list `createColumns` did not make, and for one declared over another collection.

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
| chooses a saved view | `open(viewId)` |
| names a view, or answers a dialog of the saved views | `type(text)`, `submit()` |
| closes such a dialog, by Escape or its cancel button | `close(dialogId)` |

- **Keys.** Where `press` answers true, the machine took the key: prevent its default. `readKeyPress` does not know which way the text runs: add `direction` for the query bar.
- **Typed values.** A native date or number field that holds a part of a value reads as empty. Pass `false` as the third argument of `type`, in the filters form and the quick filters, or it counts as an emptied field.
- **The narrow bar's sheet.** It is built with the bar, as `{ bar }`, and shows the bar's clauses. "Add filter" goes by `startWalk`, `goBack`, `choose(id)`, `type(text)` and `add`, and its keys by `press`. Where the dialog asks to close, call `cancel()`: when it answers true, keep the dialog open. Put `filtersId` as `data-control` on what holds the filters form.
- **When text applies.** In the filters form and the search, as it is typed. In a quick filter, on Enter or on leaving. In the query bar, once a clause is complete, on Enter or on leaving. The machines decide this from what you report, so report every change as it happens.
- **Links and forms.** Pagination keeps its links once scripts run. A click on one that `isPlainClick` accepts is yours to handle in place, and any other belongs to the browser. A form's own submission is cancelled.

### Focus

`watchFocus` listens to a part and calls `arrive` and `leave`. Use it rather than your own listeners: it waits for a press to land, follows focus through shadow roots, and says nothing when only the window lost focus. [`WatchFocusOptions`](src/lib/focus/types.ts) says which moment each part needs:

- the query bar, its sheet, the sort panel and the saved views: the default;
- the quick filters and the filters form: `atOnce`.

A query bar with quick filters in it needs two reports more, both in the event that moves focus:

- from the bar to a quick filter: tell the bar `leave()`;
- from a quick filter to a chip: tell the bar `arrive(id)` before the quick filters hear that focus left. What was typed then applies, and can remove that very chip.

## What only the binding can do

**Move focus where asked.** A state with `focus` other than null asks for it. Once that state is drawn, call `moveFocus(part, focus)` and then the machine's `focused()`, whether or not focus moved. For the table's columns and the saved views, pass `onlyIfLost`: focus moves only where hiding a column, a closed dialog or a disabled button lost it. Drawn means the whole part: nested Lit elements draw after their parent, so wait for their `updateComplete` too.

**Announce.** Draw the announcer's `state` in a polite live region that is on the page, empty, before it speaks. Add each announcement as a new element, and let the others stand. A modal dialog makes the page's region inert: give it a region of its own, with `latestOnly`, and hand that announcer to the machine with `update` while the dialog is open. What a status region already says in its place is not announced again.

**Measure.**

- The table: its content width, and the width of the cells beside the columns, for `resolveTableGeometry`. Until then it answers with the declared tracks, which a server draws too.
- A column's edge: its width, its bounds and the direction of the text, as [`ColumnResizeConfig`](src/lib/table/types.ts) asks. The binding also listens for the pointer while the state is "dragging" or "placing".
- The suggestions and the panels: their place on the page.

**Keep focus in the entry.** A press on a suggestion must not take focus from the field it hangs under: prevent the default of its `mousedown`.

**Keep a table reachable.** A table that scrolls is a tab stop itself while nothing in it is one. `watchTabStops` tells which holds.

**Open and close panels.** A quick filter's panel is a popover of the binding's. Escape is never taken by the machine there, so the popover still closes.

**Hand focus back.** When the action bar leaves with focus inside it, focus returns to where it came from.

## Saved views

Draw the select, the buttons, a dialog for each of `dialogs`, and two status regions, for `status` and `notices`. While the state is `idle`, show only that saved views need scripts. A provider without the views port has none: `createViewControls` throws, and so should the part.

- **The platform opens the dialogs.** A button with `opensDialog` is an invoker of a native `dialog` (`commandfor`, `command="show-modal"`), and its press is told with `choose` as any other is. Focus then starts in the dialog and returns to the button.
- **The machine closes them.** Close a dialog whose `open` is no longer true, and do it before you move focus.
- **Tell `close` only of a dialog that is closed.** Chromium sends the event a frame late, and the dialog may be open again by then.
- **A refused name is the input's own validity.** Set `refusal` with `setCustomValidity`, report it, focus the input, and show the words beside it. Clear it as the submit button is pressed, or the browser keeps the same name from being sent again. Let the browser refuse an empty name before you call `submit`.
- **The submit button of a name dialog carries `submitId`,** disabled while `pending`. The machine asks for focus on it when the command failed.

## Long tables

`createVirtualRows` decides which rows to mount and where to scroll, so that the rows in view hold still. The table is the viewport that scrolls, and the binding measures. One set of rows belongs to one table and one `estimatedRowHeight`; `canMeasure` says whether the page has a resize observer.

1. As you draw, call `setEntries` with what `listDisplayEntries` answers. Draw `get().rows` in order, each keyed by its entry's id, with the entry's `index` as its `aria-rowindex`. `before` and `after` are the body's padding, and `gap` is a row's top margin.
2. As a row is on the page, call `attach` with its entry's id, and what it answers as the row leaves.
3. Once the table is on the page, and each time it scrolls or is resized, call `place` with its scroll and the height left under its header.
4. As a resize observer reports rows, call `measure` with their border-box heights and one row's width, then `place`.
5. After each drawing, call `settle`. Where `get()` is then no longer what you drew, draw again before the browser paints.

Where `measure` or `settle` answers a number, scroll there and `place` again. Call `retain` with the row that focus enters, and with null as focus leaves the body, but not as only the window loses it. Set `aria-busy` from `measuring`, and `aria-rowcount` to the number of all the entries and one more, for the header row. A server, and the first drawing over its page, draw `readAll()`.

Turn the browser's own scroll anchoring off on the viewport (`overflow-anchor: none`), so that only one of the two holds the rows.

Keep this out of what a table loads by itself: the application hands it over, as React's `virtualizeRows` does.

## Before scripts run

A server draws the same parts, with nothing observed. Whether they can work there depends on the address: `hasDestinations(provider)` says whether the navigation adapter spells one.

- **Links.** A control whose `href` is not null is drawn as a link. The sort and the columns say it once for all, with `linked` and `spellHref`. After `observe()` a machine's links are all null, and the control is a button.
- **Forms.** The search, the filters form and the quick filters' panels are GET forms. Give each input the `name` its state holds, add the hidden fields it lists (`hidden`, or `listHiddenFields` for a form without a machine), and draw a submit button.
- **Without an address,** draw the controls and leave out links, `name` and `method`. They wait for scripts.

When scripts take over:

- draw once as the server did, then observe;
- keep focus: a reader on a link that becomes a button must land on that button. Before the links go, note the `data-control` of the one with the focus; after, `moveFocus(part, { kind: "control", id })` finds the button;
- keep what the reader did meanwhile: tell the machine of text typed in the query bar's entry with `type`, and of "More filters" opened with `setMoreOpen`.

Whether a part draws over a server's page: React reads the server's snapshot while it hydrates, and a Lit element finds its shadow root there before it calls `super.connectedCallback()`, which makes one where there is none. Svelte has no flag that says it. For links, your binding has to be told, or draws the server's links first every time. A part whose first drawing alone depends on it can look at the place it draws into instead. Svelte's virtualized body draws an empty element just before itself, which while hydrating is the server's own: if the body after it holds rows already, the body draws every row, as the server did, and otherwise only the rows in view. A part created after that has no server's page to match. Observe its machine before its first drawing, or that drawing shows links for a moment. A binding that must create it in a render can observe it and stop at once: the machine then knows, and nothing is left listening.

## The scenarios to pass

`listScenarios()` answers every shared scenario: what a reader finds and does, said by role and name, and what must then hold. A binding passes when all of them do; `listScenarios(["QueryBar"])` answers those of one part, to start with.

Write one function that mounts the page a scenario asks for and answers with a [`ScenarioDriver`](testing/scenarios/types.ts), which reaches that page. `createPageDriver` makes one of any page: hand it the container, and how your framework draws and hydrates ([`DrivenPage`](testing/scenarios/driver/types.ts)). It needs `@testing-library/dom`, an optional peer of the core. While the page is mounted, install `installLayoutStandIn` and `installResizeObserverStandIn`, since jsdom lays nothing out: `resize` goes through the second. It opens no dialog either: `standInDialogs` does. Then:

```ts
import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import mountScenario from "./mountScenario.js";

describe("the shared scenarios", () => {
  let uninstall: () => void;
  beforeAll(() => {
    standInDialogs();
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.each(listScenarios())("$id $title", async ({ run }) => {
    installFakeClock("every");
    await run(mountScenario);
  });
});
```

- `scripts: false` asks for the server's page, and `hydrate` starts the scripts over it. It must throw where the two differ, in an attribute too. A framework that does not report every difference, as Lit and Svelte do not, needs its own check: compare the server's markup with a fresh first drawing's.
- `innerHTML` attaches no declarative shadow root: put a server's page that has some in place with `attachMarkup`.
- `flush` draws what it changed before it returns, so each step of the driver does. React has `act` and Svelte `flushSync`; in Lit, run `performUpdate()` of each element that waits, the nested ones too. It is `protected`, so your base element has to offer it.
- `advance` lets 100 ms go by on the fake clock, the time the announcer joins words for.
- A table's `columns` are plain lists. Hand them to your `createColumns` over the provider's collection, once for each table: a table takes no other list.
- A provider the binding refuses must fail the mount.

The scenarios run without a browser. The walks in [`testing/keyboard`](testing/keyboard) press real keys in a built Storybook, and run for every binding whose stories carry the same ids as React's.
