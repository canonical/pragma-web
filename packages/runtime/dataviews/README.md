# @canonical/dataviews-core

Framework-agnostic core for Canonical collection views. It holds the bounded query grammar with its window projection, the collection — schema, record identity and record types, declared once at module scope — observation channels and explicit-ID selection, the filter and action-run records, the query coordinator that owns query/window coherence and the request lifecycle, and the provider that assembles all of it into the one owner a UI binds to and drives the source, the navigation adapter and the saved views it is handed. It also holds the source contract and its first sources, which execute the request identities the coordinator issues. Logic, never markup; framework bindings are wired above this layer.

> **Stability: pre-release / experimental.** The package is on npm, and its API is still consolidating: a release may change the surface without compatibility.

## Installation

```bash
bun add @canonical/dataviews-core
```

## Status

Under active development: both DataViews packages are on npm, and a release may change the surface without compatibility. The root exports what an application calls, and four further entry points carry what bindings call or bytes the root does not. [Writing a binding](WRITING_A_BINDING.md) says how a binding uses them:

- `@canonical/dataviews-core/bindings` — the machinery every framework binding shares and no application calls: the widths a column declares and their bounds (`areSizingsEqual`, `readSizingBounds`), where a table without an id keeps its arrangement (`createMemoryPresentation`), the table's controls as machines, each a state to draw and the commands that move it (`createSortControls`, `createSortPanel`, `createColumnControls`), whose headings and menus are lists to draw, with the drag of one column's edge (`createColumnResize`) and the widths and tracks of the columns shown (`resolveTableGeometry`), the check a binding's `createColumns` makes, with what the binding adds to the list, and the one a table makes before it draws, which refuses a list `createColumns` did not make (`declareColumns`, `assertColumnsOver`), the row channels a body renders from (`createRowScopes`), a page's selection and what names a row and spells its values (`readPageSelection`, `readRowName`, `spellFieldValue`), the table's status and the entries of its body, each projected from the published state (`resolveDisplayStatus`, `areDisplayStatusesEqual`, `DISPLAY_STATUS_PHASES`, `listDisplayEntries`), all a pagination bar shows (`readPagination`), the words of a status (`describeStatus`), the filter records a root builds (`createFilterInputs`), the query bar, the sheet a narrow one opens, the quick filters, the filters form and the saved views as machines, each a state to draw and the commands that move it (`createQueryBar`, `createQueryBarSheet`, `createQuickFilters`, `createFilters`, `createViewControls`), with the key presses they take (`readKeyPress`), and what a root says (`createAnnouncer`), whether a field applies to a record (`readApplicability`), the control of the bar's entry (`ENTRY_ID`), the provider check, and the step from a provider held over any collection to its collection's types (`isDataViewsProvider`, `narrowProvider`), the list comparison (`areListsEqual`), whether links lead anywhere, what a form carries, when either moves and which click takes a link over (`hasDestinations`, `listHiddenFields`, `watchDestinations`, `isPlainClick`), and the parameters a query's members are spelled under (`QUERY_KEYS`).
- `@canonical/dataviews-core/focus` — what a binding does with the DOM's focus, the only entry that reads the DOM, and only once called: focus moved where a machine asks (`moveFocus`), a machine told where focus is (`watchFocus`), and whether Tab reaches anything in a part (`watchTabStops`).
- `@canonical/dataviews-core/indexeddb` — the local-first IndexedDB saved-view store.
- `@canonical/dataviews-core/virtualization` — which rows a virtualized table mounts, and where it scrolls so they hold still (`createVirtualRows`).

- **The collection** — `createCollection({ fields, identify, discriminator?, noun? })`, declared once at module scope: the schema, the required record identity — the record type is inferred from `identify`'s parameter, so neither is spelled by hand — the record types, when the records come in several, and what the records are called. Each field may declare a `label`, and a choices field `optionLabels`. It holds no state, so one object serves every request and every root, and it is the witness the provider is built over and the framework hooks compare by reference. A field of a nested record is named by its dot path, `config.region`.
- **Genuine providers** — a root checks what it is handed with `isDataViewsProvider` (from `./bindings`), which answers for the providers this package built and rejects structural copies: a spread of a provider is not one. A binding holds what it is handed as `AnyDataViewsProvider`, the type every provider stands for and every machine takes, and `narrowProvider` (from `./bindings`) types it again for whoever holds its collection.
- **Query grammar** — `Slice` (filters, search, ordered sort terms, ordered grouping levels) and `ResultWindow` (page, size, cursor token, collapsed group paths), paired as `Query`, the filter's conjuncts all ANDed and named by their `nth`; semantic equality is the provider's own — `isAny` and `isNone` operands are sets, sort order is never reordered, empty search is no search — and `EMPTY_SLICE` and `DEFAULT_WINDOW` — the query that restricts nothing and the window a collection starts on — as the two halves of a `Query` to encode — a link to the first page of failed machines is `encodeQuery({ schema: machines.schema, slice: { ...EMPTY_SLICE, filter: [{ field: "status", operator: "isAny", operands: ["failed"] }] }, window: DEFAULT_WINDOW })`. The host's `addPredicate` adds a conjunct beside those at its address, and one the filter already holds changes nothing, since A AND A is A. A `PredicateCondition` (from `./bindings`) names what a predicate asserts about a record — `inclusion`, `exclusion`, `match`, `range` or `presence`, with `isSet` `false` as exclusion — so every control shows a clause's condition from one mapping.
- **Schema** — `collection.schema`, built from the collection's field list; field kinds (`choices`, `number`, `presence`, `date`, `text`) decide legal operators, how an ordered term over the field compares, and inferred applied types; inputs and direct operands are validated against option membership, numeric range and ISO-8601 dates. A `choices` field is filtered by `isAny` — its value is one of the operands — and `isNone` — its value is present, a string or a number, and none of them; an absent or null value is neither. With `multiple: true` a `choices` record holds a list, and both match by element. A `text` field is ordered, and filtered by `is`, `contains`, `startsWith` and `endsWith`: its value equals the operand, holds it, begins or ends with it, once both are folded — normalised to NFC, lowercased without a locale, final sigma read as sigma, and normalised to NFC again; `isNot` and `notContains` hold exactly where `is` and `contains` do not, so a record without text matches them. The operand is taken literally, and `schema.listOperators("name")` is `["is", "isNot", "contains", "notContains", "startsWith", "endsWith"]`. A `presence` field is filtered by `isSet` with `true` or `false`. A `number` field may declare `units`, its base unit and the display units a value may be typed in, so `16 GiB` reads as `16384` where the base is MiB.
- **Observation** — every record publishes its state on a `ReadonlyChannel`, and what it hands outward is a frozen read-only view at runtime — `get` and `subscribe`, no `set` to find or cast to — so the writable channel stays with its publisher. The selection, on `provider.store.selection`, holds explicit record identities with a valid empty state.
- **Provider** — `createDataViewsProvider({ collection, source, navigation?, history?, views?, actions?, persistor?, initialState?, facets? })` owns a collection's state in `provider.store`, in four groups (`query`, `preferences`, `selection`, `result`), and every move commits once; construction starts nothing, and `observe()`, ref-counted, starts its ports. `store.reset(config?)` removes your changes under the paths `at` names in one commit, `store.listChanges(config?)` names what it would change, and what the ports and bindings drive lives on the internal `ProviderHost`, which tests reach through `readProviderHost` on `./testing`.
- **Messages** — `DataViewsMessages`, the record of every word a framework binding renders or announces — statuses, summaries, control names, announcements and hints — typed so a whole replacement misses none, and shipped in English, its plurals and ordinals worded through the platform's English rules. A binding resolves an application's messages over English with `resolveMessages` (from `./bindings`), so every binding speaks the same words. Field and option labels are the application's data, not messages; a root's `DataViewsLabels` overrides them per locale, resolved by `resolveLabels` (from `./bindings`).
- **Navigation** — the `NavigationAdapter` port (`read`, `navigate(params, { history, keepsQuery })`, `subscribe`, and an optional `spellHref`) plus three adapters. `createMemoryNavigation` is the default: the provider keeps its query there when given no `navigation`, with a history stack of its own (`back`, `forward`) and no `spellHref`. `createWindowNavigation` reads and navigates the browser's address, or a router's platform surface passed as `platform`, and spells hrefs as the current path with the parameters. `createRequestNavigation({ url })` stands on a request for a server render: it spells hrefs against the request's path and throws on `navigate`. Repeated query parameters survive every read and navigation. An edit made before the first `observe()`, as while a page hydrates, is written over the location it was made from, as one step for Back unless it is a typed search, which replaces; a location that moved meanwhile wins. Only an adapter with `spellHref` spells destinations, so without one no no-JS link or form renders.
- **Wire grammar** — `encodeQuery`/`decodeQuery`: the flat, form-compatible spelling of a query as URL parameters (`status=failed&status=cancelled`, `status__isNone=ready`, `cpu__gte=4`, `owner__isSet=true`, `name__contains=web`, `name__startsWith=api`, `q=yak`, `sort=updated__desc`, `group=status`, `page=2&size=50&cursor=…`). `isAny` is written as the bare field name; `status__isAny=failed` is read as the same predicate, its operands joined to any the bare spelling carries, and written back bare. A further conjunct takes an ordinal, `tags__isAny__1`; the first keeps its old spelling. Values are parsed to their field's own type, operators are checked against the field's kind, and — given the source's capabilities — clauses the source cannot execute are refused too; every refused clause is left out of the query and reported by parameter, with the field it addresses — a filter's field, or null for every other parameter. A key spelled `name__operator` with one of the grammar's operators is a filter even when the collection declares no such field — one since removed — and is refused as `undeclared-field`. Every other parameter naming no field of the collection is the host's and survives untouched. A host builds its own links, such as no-JS pagination destinations, with `encodeQuery` and the parameters it wants preserved. Given a null window, `encodeQuery` writes the query alone — the text a saved view stores. Presence is spelled `true` or `false`, and `owner__isSet=1` still reads as `true`.
- **Query sync** — the provider reads the navigation adapter once when built, then writes each query transition in the mode `history` gives it (a search replaces, the rest push) and adopts every move it did not make. A refused clause that narrows the result withholds the query and rides along on every destination until cleared, and a table's `table.<id>.*` parameters move into the viewer's preferences and leave the address with a replace.
- **Writing a navigation adapter** — `NavigationAdapter` is three functions and an optional fourth, and the provider touches the URL through nothing else, so a router other than `@canonical/router-core` needs only an adapter over its own history. In outline, over a history object with `location`, `push`, `replace` and `subscribe` — the shape TanStack Router's and React Router's histories share:

  ```ts
  import type { NavigationAdapter } from "@canonical/dataviews-core";

  const spell = (pathname: string, params: URLSearchParams): string => {
    const search = params.toString();
    return search === "" ? pathname : `${pathname}?${search}`;
  };

  export const createHistoryNavigation = (
    history: History,
  ): NavigationAdapter => ({
    read: () => new URLSearchParams(history.location.search),
    navigate(params, { history: mode }) {
      const href = `${spell(history.location.pathname, params)}${history.location.hash}`;
      // The provider decided push or replace per transition; the router carries it out.
      if (mode === "push") {
        history.push(href);
      } else {
        history.replace(href);
      }
    },
    // Whatever moved the URL — this navigation, Back, the router itself —
    // the listener is told and reads the location again.
    subscribe: (listener) => history.subscribe(() => listener()),
    // Present, so links and GET forms render for a reader without scripts.
    spellHref: (params) => spell(history.location.pathname, params),
  });
  ```

  The adapter must let one write reach its own subscribers at most once; the provider recognises the echo by the spelling it wrote and tolerates a router that never echoes, or applies a write after the call returns, provided it notifies as each write lands. Writes land in the order they were made; a write landing after one made later is read as the reader's move. A write must land as it was spelled — its parameters in the order and encoding given — or the provider respells it without end. A router must not drop a write silently: one it skips or abandons notifies of where the location then stands, or throws. A framework whose navigation is a function rather than a history object adapts the same way: `read` from its current URL, `navigate` through its navigate with its replace flag, `subscribe` through its location listener. `navigate` is also told `keepsQuery`: true where the new address asks for the same query as the newest one before it, as when a bare address is spelled in full or a saved view is opened over its own query. A router that loads its rows by address may then move without loading. It must still move, and it must load where the move overtakes one still loading. When in doubt it is false, as where an address without a query is left and the provider has an initial one: that costs a load and never keeps wrong rows.
- **Filter records** — per mounted root, not per provider: `createFilterInputs({ provider })` from `./bindings` builds one `FilterHandle` per field and legal operator, editing the provider's query. Two roots on one provider share the applied query and never each other's half-typed input. A typed value — text, a number or a date — edits in one input session: its first change that moves the query enters history as the filter transition's mode says — push by default — and every later change in the session replaces that entry, so typing a value is one step of history. Typing back to the value applied before the session began still leaves that one entry, identical to the one before it, so Back takes one step more than it seems to need; stepping back through history instead needs a location that can move back, which the location port does not offer yet. An edit that reads as what is applied moves nothing and starts no session. The session ends on the records' `endSessions()`, which a binding calls when the reader leaves the input or submits its form, on a discrete `set` or a `clear`, and on Back, Forward or a pasted URL, which also drops whatever was being typed. An invalid or incomplete edit keeps the applied predicate; an edit the source refuses keeps it too, with the coded refusals in the feedback; explicit `clear` is distinct from an empty edit. A handle publishes its own `nth` and the `others`.
- **Action run** — `provider.runAction` resolves with one: targets and the selection revision are captured immutably when the run begins so later selection changes never retarget execution; each target settles once; successful targets leave the selection and failures stay for review.
- **Query coordinator** — owned by the provider: addressed commands as coherent query+window transitions (a query change resets the page), request identities whose superseded completions are ignored, atomic publication of rows, group summaries, counts, cursors and provenance, the generation `store.reset()` ends, and `adopt` for externally authoritative state such as back/forward navigation. Provenance is the request the coordinator issued — the slice and window the rows answer — never anything the source says about them. A refusal or failure over retained rows reports `refresh-failed` while those rows still answer the current query, so a failed refresh is never silent; over rows an earlier query produced it reports `stale`; with no rows at all it reports `failed`.
- **Rows** — `rows` on `provider.store.result.state`, the ordered model of one result, keyed by each record's stable identity rather than its position, carrying unchanged entries across reorders and republications, and answering with a result rather than throwing, so an ambiguous identity fails the completion the rows arrived in instead of the call that built them; `createRowScopes` (from `./bindings`): one observation scope per row identity, shared by every cell of that row, with a channel per observed field so an unchanged value never notifies its cell.
- **Geometry** (from `./bindings`) — the state of `createColumnControls` holds it as `geometry`: `layout`, the widths a table declares and those its presentation holds, clamped to the declared bounds, and `interaction`, one clamped live resize preview that never touches the presentation until it commits. `resolveTableGeometry` gives the widths and the one CSS track list a renderer publishes: fixed columns reserve their declared width, flexible ones share what is left by weight until capped, and declared widths survive an overflow (the container scrolls).
- **Writing a source** — `declareCapabilities(collection, declaration)` builds the complete frozen capability record a source publishes, typed against the collection's schema: a filter operator is checked per field kind, so `status: ["gte"]` on a `choices` field does not compile, and a member left out is refused — no filter on that field, no search, no sort, counts unknown, no actions, no facets. A facet is what a source computes over every record the query matches, with that field's own predicates lifted so the other values keep their counts: for a `choices` or `presence` field each value held with its count, for a `number` or `date` field the least and greatest value. A source declares the fields it computes facets for, the provider's `facets` names the ones every request asks for — throwing for one the source does not declare, and for a filterable `choices` field whose options are the server's and whose facet it leaves out — and the page answers them, on `outcome.facets` of `store.result.state`. `readSlice(collection, slice)` reads a request's slice by field, typed from the schema — a field whose kind accepts several operators as a record keyed by operator: a `choices` filter as its `isAny` and `isNone` sets, a number or date filter as its bounds, a text filter as its text under each of its operators; a presence field as `true` or `false` — plus the search text and the ordered sort terms — so an adapter finds the status filter by name instead of scanning predicates. `createPage({ rows, matched, more, cursors, facets })` builds the envelope: a count given is exact, a count left out is unknown, and the pageable count is the matched count while nothing collapses rows out of a page.
- **Sources** — the provider runs its source against the coordinator's request lifecycle: it executes exactly the newest request identity, drops completions from released or superseded executions, refuses — before execution, so a refusal costs no round trip — a request the source has not declared support for, holds every count to what the declaration allows, and republishes a later delivery of the same query under a fresh identity so retained rows never carry another request's provenance. `readDelivery(request)` answers what the source already holds, or null when it would have to wait, and starts nothing. The provider reads it as it is built, on a server, before hydration and in the browser alike, so a page already held is drawn without a call to `refresh()`; the array source always answers, the query-client and Relay sources answer from their client's cache, and a source that answers null is asked for nothing until the provider is observed. Taking up rows already drawn still executes their request once, so the source follows later changes: a source that answers it from what it holds, as the array source does, costs no round trip, and a remote one without a cache fetches the page on screen again. `createDataViewsProvider` throws when a declared capability has no port to serve it, so a declaration is never a promise the source cannot keep. `createArraySource` is the default and recommended source — complete local input, so both of its counts are exact rather than one loaded page's. It takes the `collection`, filters each field with the operators its kind accepts, orders by every schema field, runs `defaultSort` when a query states no term of its own, orders each field's empty values `first` or `last` as `empties` places them, and collates text at the root locale with numeric ordering unless `collation` names another tag. `createQuerySource` runs over an observable query client such as TanStack Query, reached through a structural observer surface so no query library is imported here or forced on consumers. It keeps each page under `[...queryKey, spellQueryKey(query), facets]`, so a server can load a page into the client under the key the source will read; two queries have one key exactly when they ask for the same rows. The client's `staleTime` decides whether showing a page fetches it; `provider.refresh()` always fetches, once, over the rows shown. `createLoadedSource({ loaded, capabilities, reload })` runs over answers the application loads itself — a server's `load`, a router's loader: the first answer is drawn at once, `accept(answer)` hands over the next, an answer reaches only a request for its own query, and a refresh runs `reload`, ending with a failure that names both queries where it brought another query's page. `createRelaySource` runs over a forward-paginating Relay connection through a structural environment surface that Relay's own `Environment` satisfies: each request retains its operation, delivers a page already in the store at once, fetches it, and follows every later store change — a mutation or a local update — so Relay's store stays the only cache. It pages forward from each page's end cursor or from a token the window carries, and refuses — structurally, with `code: "unreachable-page"` — a page it can reach neither way, as after a reload onto page three, instead of inventing one. The query pages by its own `first` and `after` arguments: one paging through `@connection` is refused, since Relay merges such a connection's pages into one list. A missing `totalCount` counts nothing, never zero, and a page with a missing record fails rather than being delivered shorter. Both network sources take an optional `isForbidden(error)`: an error it answers true for — a 401 or a 403, as the application reads its client's errors — is delivered as `{ status: "forbidden", cause }`, with no reason, since a server's words about permissions are not rendered; a check that throws leaves the error a failure. A forbidden delivery withdraws every row, count and facet, even rows kept from before, and the table's status is `no-access`, announced once: "You do not have permission to see these items." Filters, search and the sort stay operable, and a change asks again; the selection, which holds ids, is left alone. A control reads `provider.store.query.listRefusals(query)` before offering a destination — it composes the declaration's check with the source's own, which the declaration cannot express — and `provider.capabilities` is the frozen copy of the declaration, for a source whose own object was never frozen.

Rows are opaque to the core: sources execute request identities and deliver one envelope per page — rows, group summaries, two counts each carrying its own exactness, whether more exists, and page cursors — and they own transport, cache, retry and invalidation through the application's existing query library — this package never runs a competing one. Nothing here knows a data source, a router or the DOM.

## Working without JavaScript

**Memory is the default.** Given no `navigation`, the provider keeps the `query` group in memory, and nothing works without scripts. A server render draws the filter, search, sort and pagination controls inert, showing the query; they work once the page hydrates.

**What the no-JS baseline needs:**

- an adapter with `spellHref`: `createWindowNavigation`, a router adapter, or one of your own;
- a server that builds the provider from the request through the same kind of adapter, and hands the client `initialState` and the query it stood on.

`store.query.spellHref(destination)` returns null without `spellHref`, and every no-JS link and form checks it before it renders.

**How to opt in:**

```ts
const provider = createDataViewsProvider({
  collection, source, initialState,
  navigation: createWindowNavigation(),
});
```

**The server:**

```ts
const navigation = createRequestNavigation({ url: request.url });
const provider = createDataViewsProvider({ collection, source, navigation, initialState });
const html = render(provider);
const handoff = { initialState, query: provider.store.readSnapshot() };
```

The client builds its provider over `createWindowNavigation()` and `handoff.initialState`. Under memory on both sides, it seeds `createMemoryNavigation({ params: handoff.query.query })`. Both sides use the same kind of adapter, one with `spellHref` or both without, or the first client frame draws other markup than the server's.

**Columns.** The no-JS Settings form writes `table.<id>.order` and `table.<id>.hidden` to the address, and the server draws them. With scripts, every read of the address that carries them moves them into the viewer's preferences and strips them with a replace. Links spelled for a scripted viewer never carry them.

A server that knows the viewer's arrangement, as from a cookie, puts it in `initialState.preferences`, the same keyed record a persistor reads. The server and the first client frame draw it, so the table does not move at hydration; the persistor's first read then replaces it, and without a persistor it is where the session starts.

## Ordering

Every source declares the order its pages come in, and an empty `slice.sort` means that declared default — never "unordered". The ordering rows are actually in is the group levels, then the query's own terms or the source's default, then the tiebreak the source appends itself. A field appears once; a field spelled twice collapses to its first occurrence in canonicalization, in `setSort` and on decode, so one effective ordering keeps one request identity.

Local execution compares each term through its field's kind:

- **text** through an `Intl.Collator` at the locale the *source* declares — the root collation with numeric ordering by default, so `item2` precedes `item10` — never the viewer's, so a server render, a local execution and a shared link agree. A tag the runtime has no data for would resolve to the viewer's locale, so text compares by digit runs instead — numbers numerically, everything else by code point — which is the same everywhere; so does a runtime with no collator at all. A tag that is not well formed names no collation, and text compares by code unit. An empty string carries nothing to order by, so a blank cell goes with the empties rather than ahead of every name;
- **choices** by declared option index, so a status column reads as its lifecycle rather than alphabetically; a value the options do not list orders after every one they do;
- **date** as instants, so a calendar-date string, an ISO-8601 string with `Z` or an offset, a `Date` and epoch milliseconds interleave chronologically. A time of day carrying no offset has no instant: ECMA-262 reads it as local time, which orders one way on a server and another in a browser;
- **presence** unset before set, anything but an absent or null value counting as set: `false` and `true` tie, so the next term or the tiebreak orders them. A presence field has no empty value, so only a row of a record type it does not apply to orders with the empties;
- **number** numerically.

A value the kind has none of — absent, null, a blank cell, or outside its domain — orders after every value that has one, **in both directions**: a reader sorting a column is asking for its values, and the direction is about them. A source whose backend puts them first says so per field in `empties`, and they then order before every value, in both directions alike.

On the wire a term is `sort=field__direction`, repeated in precedence order. A malformed term, or one naming no field of the schema, refuses the whole ordering with a visible issue; so does an ordering the source cannot execute, whether by field or by arity. Refused means the query runs on the source's default — never truncated, because dropping one term promotes the next into a precedence nobody asked for. A sort command pushes a history entry; a canonical respelling replaces one.

## Saved views

Saved views are local-first and opt-in. The contract — `ViewStore` and the outcome types — is exported from the package root, because types cost no bytes; only the IndexedDB implementation is imported from its own entry point, so an application that keeps no views bundles no storage:

```ts
import { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";

const store = createIndexedDBViewStore({
  indexedDB: window.indexedDB,
  database: "operations-console-views", // the store's own database
  collection: "machines",
  partition: accountId, // opaque; never a credential
});
```

Give the store to the provider — `createDataViewsProvider({ collection, source, views: createSavedViews(store), persistor: store })` — and `provider.views` opens, reverts, saves, saves as, renames and removes views over it, and knows the open one and whether the live query has moved from it. The store is first read when the provider is first observed, and the last release stops hearing it. A provider given no `views` has `provider.views === null`, and ships no part of the saved views: no store means no views, never views kept in memory. The IndexedDB store implements the persistor too (below), which is why it is given twice.

The scope — database, collection and partition — is fixed at construction; switching account means disposing the store and constructing another, and one partition never sees another's views. Deleting a previous account's stored views is the application's decision, not an effect of disposing.

- **One saved representation** — a view is a name, the query text — stored verbatim, so write it canonical with `encodeQuery({ schema, slice, window: null }).toString()` — optional presentation saved with it, a revision and ISO 8601 timestamps. Opening one reads the text back with `decodeQuery`, which reports any clause the current schema or source refuses rather than executing it, and adopts it on the provider on the first page, keeping the page size. Whether the live query differs from the view is derived by comparing the queries, never stored.
- **Transactional revisions** — `update(view, changes)` and `remove(view)` take the view as last read and succeed only at its revision; anything else is an explicit `conflict` carrying the view as stored now, to read again, save as new, or overwrite by passing it back. Two tabs editing one view conflict rather than one silently winning. `create` takes a caller-minted id, so a creation retried after a lost response finds the view it made instead of duplicating it.
- **Pins apart from the view** — a pin is a viewer preference, kept apart from the saved view; `pin(id)` and `unpin(id)` are idempotent. The viewer's arrangement is the persistor's (below), which this store implements too; removing a view removes its pin and, in this store, its own preferences with it.
- **Versioned storage** — the database schema and the record format are both version 1. A record in another format, or one that is malformed, is listed as `unreadable` with its reason and is never overwritten, so an older client never destroys a newer one's data. A database a newer client has upgraded cannot be opened, and says so.
- **Honest failure** — storage the browser blocks, has no room in, or cannot open rejects with the platform's error as `cause`; nothing falls back to memory and claims to have saved. The query and rows stay usable; a failed open is retried by the next call. A read still in flight when the store is disposed rejects; a write that committed still resolves.
- **Across tabs** — `subscribe` hears this tab's writes and, through a `BroadcastChannel` where the platform has one, other tabs'. The channel is open only while somebody listens, so creating a store keeps no process alive. It says only that something changed, and IndexedDB stays the authority to read again.

A REST-backed store is the application's own: it implements the same `ViewStore` contract, the revision preconditions included, and no REST adapter ships here.

## Presentation

The presentation is what a renderer shows and how — column widths, column order and which columns are hidden — and `provider.store.preferences` is its one authority: each table keeps its arrangement in it under its own id, and a view opened re-arranges them all. It exists on every provider. The arrangement is layered, lowest first and merged key by key: the columns' declared defaults (their sizing and order, every column shown — the renderer's, and beneath everything stored); then, with a view open, the arrangement the view was saved with and the viewer's own changes to that view, or, with none open, the viewer's default arrangement, which never shows through an open view. A change writes the viewer's own layer — the open view's preferences, or the default arrangement while none is open — so a view stays as it was saved for whoever opens it next; save-as snapshots the arrangement in force into the new view, save writes the query alone, and "modified" never counts the arrangement.

Where the viewer's layers live is the `persistor`, a small record-per-key contract of its own — `Persistor`, exported from the root. In outline, with `Preferences` for a record of JSON values by key, where a patch may also hold `undefined`:

```ts
type Persistor = {
  readPresentation(target: "default" | { view: string }): Promise<Preferences>;
  patchPresentation(target, patch: Preferences): Promise<{ status: "saved" | "missing" }>;
  clearPresentation(target, scopes?: readonly string[]): Promise<{ status: "saved" | "missing" }>;
  subscribe(listener: () => void): () => void;
};
```

An implementation guarantees that `readPresentation` resolves the keys stored at the target, empty for a view that does not exist; that `patchPresentation` applies every key of the patch atomically with the last committed write winning for one key only, so patches of different keys never overwrite each other, and a key patched to `undefined` is removed; that `clearPresentation` removes atomically every key at the target, or only those under its scopes — `table` for every table, `table.<id>` for one, or one exact key, so clearing `table.t.width.owner` leaves `table.t.width.owner.name`; that both resolve `missing` for a view the persistor does not have, whereupon the presentation drops that view's changes and retries nothing; that storage failures reject and never resolve as saved; and that `subscribe` hears every change, here or in another tab, before the write that made it resolves, so a read begun after a write was called sees it. The IndexedDB store implements it, clearing in one transaction; an application may pass a `localStorage`-backed persistor or its own server preferences instead, or nothing — then the presentation lives in memory for the session, over the same record and with the same behaviour, and nothing claims it was saved.

Changes apply at once and are written behind, batched per target and flushed when the last observer releases; a change not yet sent when a read began, or whose write failed, wins over that read, and a failed write is reported on `presentationReason` and retried by `refresh()`. The table keys — `table.<id>.width.<column id>`, `table.<id>.order` and `table.<id>.hidden` (lists of column ids), `<id>` URI-encoded (`a.b` gives `table.a%2Eb.order`, `order` gives `table.%6Frder.order`) — are read by `createColumnControls`: an id naming no declared column is ignored, a declared column the order does not name keeps its declared place, a column declared not hideable is never hidden, and at least one column stays visible.

## Records of several types

One collection may hold records of several types — an LXD list of containers
and virtual machines, a Juju list of machines and units. The collection names
one `choices` field of its schema as the discriminator, and every row carries
it:

```ts
export const instances = createCollection({
  identify: (instance: Instance) => instance.name, // unique across both types
  discriminator: "type", // a choices field every Instance carries
  fields: [
    { field: "type", kind: "choices", options: ["container", "virtual-machine"] },
    { field: "status", kind: "choices", options: ["Running", "Stopped"] },
    {
      field: "secureboot",
      kind: "choices",
      options: ["true", "false"],
      appliesTo: ["virtual-machine"],
    },
    { field: "processes", kind: "number", min: 0, appliesTo: ["container"] },
  ],
});
```

- **Declared, never derived.** A source whose backend sends no such field
  writes it when it builds its rows, as GraphQL servers materialise
  `__typename` and JSON:API requires `type`. A row carrying a value that is
  not one of the field's options fails the completion and is never displayed:
  the rows already on screen stay, reporting `refresh-failed` or `stale` as the
  coordinator does for any other failure, which is the treatment an ambiguous
  identity gets too. The row type is checked against the field's
  options at compile time, and the field's existence at construction.
- **The discriminator is an ordinary field.** It is filtered, sorted and
  grouped under the source's declared capabilities, with no new grammar and no
  reserved name.
- **Scoping and the not-applicable state.** `appliesTo` on a field names the
  record types it applies to; absent means every one of them. For a row of
  another type the field is *not applicable* — a third state beside value and
  empty. It satisfies no predicate, `isSet` included, and reads as absent to
  ordering, so filtering on a scoped field restricts the result to that field's
  types by meaning: nothing is added to the query, the URL or a saved view.
  `readApplicability(provider, field, row)`, from `./bindings`, answers which
  state a cell is in, for the binding that draws it. This rests on the source writing no value at a
  scoped key for a row the field does not apply to — the source's obligation,
  not something checked here.
- **Identities stay opaque strings**, unique across types within the
  provider's scope and minted by the source, which prefixes with the type only
  where its own backend's identities collide. The UI never parses one.
- **Type memory.** The host's `readRecordType(id)` answers the type of a selected
  identity, taken while the row was displayed and kept until the rows are next
  replaced after it leaves the selection, so an action's applicability to
  records selected on an earlier page is decidable without a lookup. The row on display always
  answers for itself, so this never contradicts `readApplicability`, and
  it changes only with a `rows` or a `selection` publication. An identity a
  host restored over rows this provider never modelled while they were
  selected answers null: not loaded, never assumed.

**A monomorphic collection declares no `discriminator`, and none of this
reaches it.** `collection.types` is null, `readApplicability` answers `"applies"`
for every field, `readRecordType` answers null, no row is ever read for a type,
and nothing costs anything.

## Words this package uses twice

Two words carry two settled meanings apiece, and both are fixed by decisions older than this package. Neither is renamed; which one is meant is always clear from what holds it.

- **`scope`** is a *store's* partition in the saved-view store, and a *source's* selection scope in `SourceCapabilities`, meaning whether an action may address a whole query. The collection's generation is `store.result.state.generation`, which a bare `store.reset()` advances so a completion from before the reset never publishes into after it; a row's channels are `RowChannels`, from `createRowScopes`.
- **`window`** is the *result* window — the page of a result, `page`, `size`, `cursor` and `collapsed` — everywhere in the query grammar and the source contract. Mounting only the rows near the viewport is *virtualization*, never windowing: the window is which rows the source is asked for, the virtualization which of the rows it answered with are in the DOM.

Two smaller conventions, so they are not rediscovered:

- **Every length is in CSS pixels.** `px`, `minPx` and `maxPx` carry the unit in their names; `estimatedRowHeight`, `startWidth` and the rest do not. Pixels are the only unit this package knows, so the suffix says nothing the type does not — it is kept only because renaming it reaches some two hundred places, and it will go when something else is already touching the geometry.
- **`EmptyOr<T>` rather than `T | null`.** A `PredicateOperand` may legally be `null`, so an applied value that is `null` and an applied value that is absent are different facts. The explicit `{ kind: "empty" } | { kind: "value" }` split is the only one that can tell them apart, even though no field kind applies a `null` value today.

## Virtualized tables

A table that mounts only the rows near its viewport decides which through `createVirtualRows`, imported from its own entry point, so an application that never virtualizes a table bundles none of it:

```ts
import { createVirtualRows } from "@canonical/dataviews-core/virtualization";
```

They are worked out over `listDisplayEntries`, from `./bindings`: the entries a table body displays, in order — its status row, then a row per record — each with an id unique across kinds and its logical row position, the header row being 1. It is arithmetic over estimated and measured sizes, keyed by entry id. A binding draws the rows and the space around them, reports the viewport and the sizes as plain numbers, and scrolls where it is told, so the rows in view hold still. React applications use `virtualizeRows` from `@canonical/dataviews-react/virtualization` instead.

## Test doubles

Framework bindings test against the same doubles as the core. They are experimental, from their own entry point:

```ts
import { createManualSource } from "@canonical/dataviews-core/testing";
```

The same entry holds the example machines and workloads every binding's stories show, their sources, and `answerExampleRequest`, which answers a request to the example API with a platform `Response`, so any mock server can serve it.
