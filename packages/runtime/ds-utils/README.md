# @canonical/ds-utils

Framework-agnostic helpers for the Pragma design system. These are the utilities the design system's own components are built on — navigation-tree logic, the behaviour of a combobox, a port for the URL's query, rate limiting and number formatting — shared by the React and Svelte implementations alike.

For generic string and assertion helpers with no design-system meaning (`casing`, `invariant`, `indent`, `join`), see [`@canonical/utils`](https://github.com/canonical/pragma-core/blob/main/packages/shared/utils/README.md).

## Installation

```bash
bun add @canonical/ds-utils
```

## Available Functions

### navigation

Tree helpers and reducers behind the design system's navigation components — breadcrumbs, contextual menus, side navigation. They operate on the `Item` types from `@canonical/ds-types`.

```typescript
import { annotateTree, getItemId, prepareIndex } from "@canonical/ds-utils";

// `root` is a single Item whose children hang off `root.items`.
const tree = annotateTree(root); // adds parentUrl and depth to every node
const index = prepareIndex(tree); // O(1) lookup by url or key
const id = getItemId(root); // the item's url, else its key
```

The module also exports `resolveOrientation`, `findAncestorPath`, `getParentItem`,
`getFirstInteractiveChild`, `getLastInteractiveChild`, `isInteractive` and
`createNavigationReducer`, plus the navigation action and orientation types.

Every item's id — its `url`, else its `key` — must be unique within the tree.
Two items sharing an id is off-contract input: only one can occupy the index
slot, so the later entry wins and the earlier becomes unreachable from lookups
(it can never be marked current). `prepareIndex` warns in development builds
when it detects such a collision; production is silent and keeps the same
last-write-wins behaviour.

### combobox

The behaviour of a combobox, a text field with a list of options under it, without its markup. `reduceCombobox` moves its state by one event, such as a key press. `describeCombobox` gives the attributes that tell assistive technology about it. Both are pure, so a binding for any framework can be made of them; [`@canonical/react-hooks`](../../react/hooks) has one for React, `useCombobox`.

```typescript
import {
  CLOSED_COMBOBOX,
  describeCombobox,
  reduceCombobox,
} from "@canonical/ds-utils";

const list = { options: [{ id: "paris" }, { id: "rome" }] };
let state = CLOSED_COMBOBOX;

field.addEventListener("keydown", (event) => {
  const step = reduceCombobox(state, { type: "press", press: event }, list);
  state = step.state;
  if (step.isTaken) event.preventDefault();
  if (step.chosenId !== null) choose(step.chosenId);
});

const { input, list: listbox, readOption } = describeCombobox(state, list, "cities");
input["aria-expanded"]; // false
```

An option needs an `id` that is unique within the list, across its groups. One that is `disabled` is passed over. `isMultiple` keeps the list open on a choice, and `selected`, a set of ids, says which options read as selected. When the active option leaves the list, the next move starts at an end.

### location

`createLocationQuery` gives a component one way to read and write the URL's query, whatever router owns the URL. It takes a `LocationAdapter` (`getLocation`, `navigate` and `subscribe`) and returns a `LocationQuery` (`read`, `write` and `subscribe`). The types come from `@canonical/ds-types`. Repeated parameters survive reads and writes.

```typescript
import { createLocationQuery } from "@canonical/ds-utils";
import { createBrowserAdapter } from "@canonical/router-core";

// router-core's adapters fit by shape.
const query = createLocationQuery(createBrowserAdapter());

const params = query.read(); // a fresh URLSearchParams
params.set("page", "2");
query.write(params); // replaces the current history entry
query.write(params, { history: "push" }); // appends an entry instead
const unsubscribe = query.subscribe(() => render(query.read()));
```

Another router fits by wrapping its own three functions:

```typescript
const query = createLocationQuery({
  getLocation: () => router.currentHref,
  navigate: (url, options) => router.go(url, { replace: options?.replace }),
  subscribe: (listener) => router.onChange(listener),
});
```

On the server, router-core's `createServerAdapter` serves reads for one request. `write` throws there, because the server adapter cannot navigate.

```typescript
import { createServerAdapter } from "@canonical/router-core";

const query = createLocationQuery(createServerAdapter(request.url));
```

Create the port once per adapter, not on every render, because each call returns new functions. `write` serialises with `URLSearchParams.toString()`, so spaces become `+`. `read` decodes, so the encoding does not reach consumers.

### phone

`phoneCountries` is the shared ISO 3166-1 country dataset for the design system's phone controls. Each entry carries the ISO code, English name, E.164 dial code and an optional cosmetic display mask.

```typescript
import { phoneCountries, type PhoneCountry } from "@canonical/ds-utils";

const unitedKingdom: PhoneCountry | undefined = phoneCountries.find(
  (country) => country.code === "GB",
);
// { code: "GB", name: "United Kingdom", dialCode: "+44", format: "#### ######" }
```

The masks are display-only: `#` marks a digit and separators are cosmetics, never submitted data. They are not a numbering-plan validator, and a host must still validate the number it accepts. The dataset is generated from libphonenumber metadata; do not edit it by hand.

### debounce

Creates a debounced version of a function that waits until a specified delay has passed since the last call before executing. Useful for search inputs, resize handlers, and other high-frequency events.

```typescript
import { debounce } from "@canonical/ds-utils";

const debouncedSearch = debounce(async (query: string) => {
  const response = await fetch(`/api/search?q=${query}`);
  return response.json();
}, 300);

// Multiple rapid calls result in only one execution
debouncedSearch("hello").then(console.log); // Superseded by the next call
debouncedSearch("hello w").then(console.log); // Superseded by the next call
debouncedSearch("hello world").then(console.log); // Executes after 300ms

// Cancel a pending execution
debouncedSearch("query");
debouncedSearch.cancel(); // `cancel` lives on the debounced function
```

The debounced function returns a promise and has a `cancel` method. `cancel` is a
property of the function, not of the promise it returns, and it only clears the
pending timer — the promise for a cancelled call never settles. Each new call
clears the pending timer, so only the last call in a burst settles — a superseded
promise never resolves, which is why the examples above use `.then` rather than
`await`.

### throttle

Rate-limits a function so a burst of calls costs one invocation. The call fires on the trailing edge: once the calls stop, and `wait` milliseconds after the last one. Useful for scroll handlers, continuous input events, and rate-limited operations.

```typescript
import { throttle } from "@canonical/ds-utils";

const throttledResize = throttle(() => {
  console.log("Window resized");
}, 500);

window.addEventListener("resize", throttledResize);
// Logs once, 500ms after the resizing stops
```

### humanizeNumber

Formats numbers for human readability with appropriate unit suffixes and precision. It returns a `HumanizeResult` — the string to display, the original value, and the unit that was applied — so a caller can render the unit separately, for example in an aria-label.

```typescript
import { humanizeNumber } from "@canonical/ds-utils";

humanizeNumber(1234); // { displayValue: "1.2k+", value: 1234, unit: "k" }
humanizeNumber(1500000); // { displayValue: "1.5M", value: 1500000, unit: "M" }
```

The value is truncated to three characters, and `overflowIndicator` (`"+"` by
default) is appended whenever that truncation loses precision. Units, the
magnitude base and the overflow indicator are all configurable through
`HumanizeNumberOptions`.

### pluralize

Returns the singular or plural form of a word based on a count. With no options it pluralizes `"item"`; with only a `singular` it appends an `s`.

```typescript
import { pluralize } from "@canonical/ds-utils";

pluralize(1); // "item"
pluralize(5); // "items"
pluralize(1, { singular: "box", plural: "boxes" }); // "box"
pluralize(3, { singular: "box", plural: "boxes" }); // "boxes"
```

### modifierClass

Returns the CSS class that applies a modifier value. Modifier values are snake case, as in `ModifierFamily<"lifecycle">`; the classes the design tokens emit are kebab case. Components keep the value as it is and convert it where it becomes a class.

```typescript
import { modifierClass } from "@canonical/ds-utils";

modifierClass("in_progress"); // "in-progress"
modifierClass("warning"); // "warning"
modifierClass(undefined); // undefined
```

### AllOrNone

A type helper for props where a group of fields must be supplied together or not at all.

```typescript
import type { AllOrNone } from "@canonical/ds-utils";

type Example = AllOrNone<{ a: string; b: number }>;

const both: Example = { a: "hello", b: 42 }; // OK
const neither: Example = {}; // OK
const partial: Example = { a: "hello" }; // Error
```

## Design Philosophy

Functions only enter this package after proving useful across multiple packages. Premature abstraction is actively avoided. If a utility is only needed in one place, it belongs in that package until a second use case emerges.

Each function is fully typed with comprehensive TSDoc comments. The package's only dependency is `@canonical/ds-types`, from which it uses types alone, so it adds no runtime weight of its own.
