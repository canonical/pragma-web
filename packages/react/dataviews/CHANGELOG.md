# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [0.54.0](https://github.com/canonical/pragma-web/compare/v0.53.0...v0.54.0) (2026-12-22)

### Bug Fixes

* **dataviews-react:** types the spare machines for TypeScript 7.1 ([3195dd4](https://github.com/canonical/pragma-web/commit/3195dd43e31cf80348a027c7c22b3567189018f2))


# [0.53.0](https://github.com/canonical/pragma-web/compare/v0.53.0-experimental.0...v0.53.0) (2026-12-20)

**Note:** Version bump only for package @canonical/dataviews-react





# [0.53.0-experimental.0](https://github.com/canonical/pragma-web/compare/v0.52.0...v0.53.0-experimental.0) (2026-12-20)

**Note:** Version bump only for package @canonical/dataviews-react





# [0.52.0](https://github.com/canonical/pragma-web/compare/v0.51.0...v0.52.0) (2026-12-17)

### Bug Fixes

* **monorepo:** stops publishing source maps without their sources ([#1643](https://github.com/canonical/pragma-web/issues/1643)) ([247664f](https://github.com/canonical/pragma-web/commit/247664f57cc2564d278b3ea8e9330c69b21dfa67))


# [0.51.0](https://github.com/canonical/pragma-web/compare/v0.50.0...v0.51.0) (2026-12-06)

* feat(dataviews-core,dataviews-react)!: types the table by collection (#1782) ([545663b](https://github.com/canonical/pragma-web/commit/545663b214f118339a6901006d928fe6ccea7f3a)), closes [#1782](https://github.com/canonical/pragma-web/issues/1782)

### Bug Fixes

* **dataviews-react:** seats the sheet's close button at 24 px ([#1781](https://github.com/canonical/pragma-web/issues/1781)) ([4cea917](https://github.com/canonical/pragma-web/commit/4cea91786e2c76de9618d51c34b43645dcf4bf1d)), closes [#1659](https://github.com/canonical/pragma-web/issues/1659)

### BREAKING CHANGES

* `setSort`, `sort.default` and `defaultSort` refuse
  undeclared fields at compile time. `ArraySourceConfig<TRow>` is now
  `ArraySourceConfig<TFields, TRow>`, and `createArraySource<TRow>` no
  longer takes the record type alone. A provider over typed fields no
  longer assigns to `DataViewsProvider` over the widest field list.

  * test(dataviews-core): pins reading and spelling a field by its dot path

  A dot path reads one own property per segment and reads nothing where a
  segment is absent. Each segment keeps the delimiter rule, and the whole
  path keeps the reserved rule. A filter, a search, an ordering, a facet
  and a row scope each read a nested field by its path. The rows a path
  does not yet satisfy are marked as expected failures.

  * feat(dataviews-core)!: reads a nested field by its dot path

  A field of a nested record is named by its dot path, `config.region`,
  and read one own property per segment. An absent segment reads as
  empty. Each read is compiled once per filter, search, ordering, facet
  or row scope.

  On the wire, the reserved rule holds for the whole path and the
  delimiter rule for each segment; an empty segment is refused.
* a collection, and a provider over it, no longer assign
  to a collection or a provider over a narrower record type.

  * feat(dataviews-react): declares a table's columns over its collection

  `createColumns({ collection, columns })` returns frozen columns. A
  column names one of the collection's fields, and its own content is
  handed that field's value at its type, with `undefined` where the
  field's definition scopes it, and the record. `id` defaults to the
  field; two columns sharing an id throw. A column with an `id` and a
  `cell` and no field draws its record, and throws where its id names a
  field. A name holding a dot types as the path it is read as; a name no
  record type declares reads `unknown`, and a key only an index signature
  matches may read `undefined`.

  The list is registered against its collection. A table or cards over
  another collection throw at mount, naming it. Columns written by hand
  are not checked.

  * feat(dataviews-react): infers connected records from their columns

  `createColumns` brands its list with the record type; the root exports
  the branded type as `DeclaredColumns`. The connected `DataTable`, cards
  and chart with its table take the record type from that brand alone;
  plain columns read `RowRecord`. Over branded columns, `getRowLabel`
  reads a typed record with no cast. One bridge narrows the root's
  provider after the collection check.

  * docs(dataviews-react): says an unorderable sortable column is plain

  A `sortable` column on a field the source cannot order draws a plain
  heading and never throws. The README, the table and recipe pages, the
  `sortable` TSDoc and the stories' helper say so.

  * docs(dataviews-react): declares story columns through createColumns

  Every story declares its columns over its collection through
  `createColumns`, and its "Show code" text says the same. The
  server-backed columns and their source text follow. Each `getRowLabel`
  reads a typed record, so the `String(row["name"])` casts go, and each
  shown `nameMachine` stays at module scope over a `Machine`. Custom
  cells read the record they are handed. The query bar's pooled
  stories declare the same columns over the pooled machines.

  * docs(dataviews-react): shows records of several types in one table

  A story lists LXD containers and virtual machines in one table. Image
  and Cores draw a dash read as "Not applicable" where they do not apply,
  each heading names the types it applies to, Region reads a nested field
  by its dot path, and the Runs cell narrows on the record's type.

  * docs(dataviews-react): writes the recipes with typed columns

  The recipe pages and the README declare columns through `createColumns`
  and name rows from a typed record. The cell recipe reads its record from
  its props, and a recipe shows records of several types in one table.
  Each snippet imports what it uses.
* a column's `cell` is a function component, no longer
  a class. A cell is handed undefined where its field does not apply;
  `DisplayFieldCellProps` requires `record` and `applicability`.
  Columns and fields take the provider's record type: a list annotated
  over `RowRecord` no longer passes for an `interface` record type;
  annotate `DataTableColumn<TRow>`.

  * feat(dataviews-core,dataviews-react)!: dashes inapplicable fields

  The default text draws a dash, read as "Not applicable", where its field
  does not apply to the record's type, in a table and on a card. The
  words are cellNotApplicable, in English and in the French story locale.
* a field name holding a dot is read as a path, so an
  own key with a literal dot no longer reads; a name with an empty
  segment is refused.

  * test(dataviews-react): shapes the workload fixture as LXD records

  The workload fixture becomes an LXD-shaped list under src/storybook:
  containers run from an image, virtual machines take cores, both on a
  host in a region. createWorkloadProvider takes the records, these by
  default, and hands back the provider and its source; the card rows
  read the new records.

  * test(dataviews-react): pins the cells of a field a record's type lacks

  A cell whose field does not apply to its record's type is named "Not
  applicable", in a table and on a card, and redraws when its record
  returns as another type. Both are marked as expected failures.

  * feat(dataviews-react)!: hands cells their record and applicability

  `DisplayFieldCellProps<TValue, TRow>` gains `record` and
  `applicability`, and `DisplayField` and `DataTableColumn` take the
  record type. A field's own content draws again whenever a field of its
  record moves; the default text stays on its own field.
* a whole DataViewsMessages record needs
  columnAppliesTo.

  * fix(dataviews-core)!: holds a collection to its own record type

  `Collection` is invariant in its record type. A collection identifying
  `Machine` no longer passes as one over a narrower record, so whatever
  is declared over it reads `Machine` and nothing narrower.
* the default text draws a dash where its field does not
  apply, and a whole DataViewsMessages record needs cellNotApplicable.

  * feat(dataviews-core,dataviews-react)!: names a scoped heading's types

  A scoped column's heading is described by the record types its field
  applies to, worded by columnAppliesTo({ types }), in English and in the
  French story locale.


# [0.50.0](https://github.com/canonical/pragma-web/compare/v0.49.0...v0.50.0) (2026-12-05)

**Note:** Version bump only for package @canonical/dataviews-react





# [0.49.0](https://github.com/canonical/pragma-web/compare/v0.48.0...v0.49.0) (2026-12-03)

### Bug Fixes

* **dataviews-react:** expect a loading button to stay focusable ([#1815](https://github.com/canonical/pragma-web/issues/1815)) ([c4ad5e5](https://github.com/canonical/pragma-web/commit/c4ad5e5707b590e137d183e6dc76631efd63ccc2))


# [0.48.0](https://github.com/canonical/pragma-web/compare/v0.47.0...v0.48.0) (2026-12-02)

* feat(dataviews-core,dataviews-react)!: marks loading parts busy (#1687) ([2390c52](https://github.com/canonical/pragma-web/commit/2390c52668e60aacc5c9757f8775d3d995beedc9)), closes [#1687](https://github.com/canonical/pragma-web/issues/1687)
* feat(dataviews-core,dataviews-react)!: keeps table settings per table (#1756) ([a4cdf4a](https://github.com/canonical/pragma-web/commit/a4cdf4a9f253e033b732d21bda229bd987b8c832)), closes [#1756](https://github.com/canonical/pragma-web/issues/1756)
* feat(dataviews-core,dataviews-react)!: takes message facts as objects (#1759) ([331b558](https://github.com/canonical/pragma-web/commit/331b558bccedd9748fcfee5d15afcdbd8d541ef2)), closes [#1759](https://github.com/canonical/pragma-web/issues/1759)
* refactor(dataviews-react)!: passes optional hook inputs as options (#1754) ([57efe09](https://github.com/canonical/pragma-web/commit/57efe097049813da48e4d0a811cc966289c6e292)), closes [#1754](https://github.com/canonical/pragma-web/issues/1754)
* feat(dataviews-core,dataviews-react)!: adds DataViews.QueryBar (#1640) ([a821344](https://github.com/canonical/pragma-web/commit/a82134466311f24c8150ca4441dd93158480f8e6)), closes [#1640](https://github.com/canonical/pragma-web/issues/1640)
* feat(dataviews-core,dataviews-react)!: adds text, presence and units (#1638) ([499aef1](https://github.com/canonical/pragma-web/commit/499aef1e96f0271308fba06a9ecc4a5780fffa57)), closes [#1638](https://github.com/canonical/pragma-web/issues/1638)
* fix(dataviews-core,dataviews-react)!: meets the standards in controls (#1644) ([16bc3a1](https://github.com/canonical/pragma-web/commit/16bc3a1568c4ca6d28920811a0bd3c8380582112)), closes [#1644](https://github.com/canonical/pragma-web/issues/1644)
* fix(dataviews-core,dataviews-react)!: meets the standards in the table (#1621) ([24d8d9c](https://github.com/canonical/pragma-web/commit/24d8d9cfa2493d67f8aa6cb387479aef28b08b9a)), closes [#1621](https://github.com/canonical/pragma-web/issues/1621) [pragma-core#127](https://github.com/pragma-core/issues/127)
* fix(dataviews-core,dataviews-react)!: meets the code standards (#1618) ([a4a78ef](https://github.com/canonical/pragma-web/commit/a4a78ef566a05643fa004b9404c8d96c004fa38c)), closes [#1618](https://github.com/canonical/pragma-web/issues/1618) [pragma-core#188](https://github.com/pragma-core/issues/188)
* feat(dataviews-core,dataviews-react)!: ANDs predicates, clears by part (#1616) ([0571ec9](https://github.com/canonical/pragma-web/commit/0571ec9fd412d7c17b730f0f8e1cdf2d8741fc25)), closes [#1616](https://github.com/canonical/pragma-web/issues/1616)

### Bug Fixes

* **dataviews-core,dataviews-react:** fixes statuses, filters and focus ([#1753](https://github.com/canonical/pragma-web/issues/1753)) ([dd84a17](https://github.com/canonical/pragma-web/commit/dd84a17951b83d608d4889cd9891ec5c84e1d907))
* **dataviews-react:** closes the On toggle story's panel from its trigger ([#1728](https://github.com/canonical/pragma-web/issues/1728)) ([8ea0010](https://github.com/canonical/pragma-web/commit/8ea00101c860b68a8d722c74caf7189bf13abac2))
* **dataviews-react:** gives the axe sweeps a timeout that survives a contended runner ([#1633](https://github.com/canonical/pragma-web/issues/1633)) ([e759905](https://github.com/canonical/pragma-web/commit/e759905a4f93991d87448307dd5e626da9a430b8))
* **deps:** bumps dependency jsdom to v31 ([#1631](https://github.com/canonical/pragma-web/issues/1631)) ([2a84551](https://github.com/canonical/pragma-web/commit/2a8455140e4c039b6a8e806bc0ac78d0f6aa4183))
* **deps:** bumps pragma-core to v0.46.0 ([#1626](https://github.com/canonical/pragma-web/issues/1626)) ([440743e](https://github.com/canonical/pragma-web/commit/440743e40df3812d51e7adc0ff41bc8c56c3a8b9))

### Features

* **dataviews-core,dataviews-react:** adds the query bar's narrow sheet ([#1688](https://github.com/canonical/pragma-web/issues/1688)) ([3839898](https://github.com/canonical/pragma-web/commit/3839898966964a61ebbfebc63d99eb61dcfecb03))
* **dataviews-core,dataviews-react:** adds the query bar's quick filters ([#1686](https://github.com/canonical/pragma-web/issues/1686)) ([6c25b1b](https://github.com/canonical/pragma-web/commit/6c25b1b50f2cede30d9260edd91ac614f1380457))
* **dataviews-core,dataviews-react:** adds the query bar's states and no-JS form ([#1680](https://github.com/canonical/pragma-web/issues/1680)) ([0483c31](https://github.com/canonical/pragma-web/commit/0483c313a8e86db9627e442189ef4e1330baf6bf))
* **dataviews-core,dataviews-react:** applies the first review fixes ([#1610](https://github.com/canonical/pragma-web/issues/1610)) ([5248a19](https://github.com/canonical/pragma-web/commit/5248a1935705cc7faa233139d5269fb71e30bacb)), closes [canonical/pragma-core#127](https://github.com/canonical/pragma-core/issues/127) [canonical/pragma-core#127](https://github.com/canonical/pragma-core/issues/127) [canonical/pragma-core#127](https://github.com/canonical/pragma-core/issues/127) [canonical/pragma-core#132](https://github.com/canonical/pragma-core/issues/132)
* **dataviews-core,dataviews-react:** reads the query as clauses ([#1639](https://github.com/canonical/pragma-web/issues/1639)) ([b830472](https://github.com/canonical/pragma-web/commit/b830472dc0265262dc9784ce9e345893dc863c94))
* **dataviews-react:** adds QueryChip and the QueryChips group ([#1641](https://github.com/canonical/pragma-web/issues/1641)) ([20c474a](https://github.com/canonical/pragma-web/commit/20c474a5073fc756ab4371e2adf48fc0a501a4d2))
* **dataviews-react:** adds QueryInput and FilterButton ([#1642](https://github.com/canonical/pragma-web/issues/1642)) ([98c4166](https://github.com/canonical/pragma-web/commit/98c41666b0b846258d4121cc8478572503781df6))

### BREAKING CHANGES

* --data-table-pagination-bar-control-size is gone.

  * fix(dataviews-react): lets the saved views follow the density scope

  The saved views no longer override the form layer's input tokens, so
  their select and name input follow the density of the page around
* `QueryCommand.setPredicate.replaces` and the host's
  `setPredicate(predicate, replaces)` are removed; the second parameter is
  now the conjunct's `nth`.

  * feat(dataviews-core): keeps a filter record on the conjunct it edits

  A record keeps its conjunct while it stands, so an edit that sorts past
  another conjunct no longer jumps. Each handle publishes its own `nth`
  and `others`, the conjuncts it does not edit.

  * feat(dataviews-core): clears the filter or the search in one commit

  `provider.clear(paths)` empties the filter, the search or both, with
  their refused clauses, in one transition. A filter clear pushes, a
  search-only clear replaces, and an empty clear commits nothing.

  * feat(dataviews-core,dataviews-react): shows further conjuncts

  Each further conjunct gets a read-only row after its control, with a
  Clear. Before scripts the Clear is a link and hidden inputs carry the
  conjunct through a GET submission under its own ordinal.

  * docs(dataviews-core,dataviews-react): documents repeated conjuncts

  Documents the ordinal spelling, `provider.clear(paths)` and the
  further-conjunct rows.
* a reachable page control wears `ds page-control`, not
  `ds button tertiary`, and the pagination bar's
  --data-table-pagination-bar-control-padding-inline-end token is gone.

  * test(dataviews-react): pins the table's menus before the popover menus

  Both menus add no window listener while closed, and the header menu is
  named by its column. Escape closes a header menu with focus back on its
  trigger, on the keyboard pass. Expected failures mark what changes: each
  trigger is an icon button with no chevron that opens a popover menu,
  and the settings links sit in that popover before scripts run.

  * chore(dataviews-react): names the token shims by dependency alone

  The table sheet's design-token shim markers name the token family they
  wait on and nothing else.

  * fix(dataviews-react)!: opens the table's menus as popover menus

  The header and settings menus are the design system's DropdownButton
  with no chevron: each is one withDropdownMenu over the icon button,
  given its items and what choosing one does. The popover opens with no
  script, so before scripts run the settings items are real links, and
  the disclosure, the menu phase hook and the restyled trigger go. A
  text heading names the header menu; any other names it through
  labelledBy. Both buttons draw their focus ring inset, as the table's
  scroll box clips the header's edges. Choosing an item closes the menu
  and returns focus to its button. Tests open menus through the Popover
  stand-in and wait on the menu's state, checked each frame.
* a selected row no longer carries the selected class.
  The status row is ds data-table-status-row, carrying data-status, in
  place of ds data-table-row status; its cell is .cell.

  * test(dataviews-react): pins the virtual body's class and padding

  Pins today's virtual body class and its trailing gap, drawn as the
  body's bottom padding.

  * refactor(dataviews-react)!: flattens the table's selectors and parts

  :where() holds the :has chains, the body's rows and the placing state
  at a root plus one state. The body is ds data-table-body, and the
  header row group is the root's .header with its .row. A virtualized
  table's root takes bounded in the table's own sheet, so VirtualBody
  needs no stylesheet and the standalone sheet ships nothing of
  virtualization.
* an isSet predicate needs one boolean operand; one built
  with no operand is refused. Links are written back as field__isSet=true,
  and field__isSet=0 is no longer read as set.

  * feat(dataviews-core,dataviews-react): matches text equal to an operand

  A text field accepts is: the value equals the operand once both are
  folded, as contains folds them. The wire spells it field__is; the bare
  key stays any-of and is read only for choices. The messages gain
  filterIs, which names the input and a further conjunct's row.

  * feat(dataviews-core,dataviews-react): matches text differing from one

  A text field accepts isNot, spelled field__isNot: it holds exactly where
  is does not, so a record without a value, or with a value that is not
  text, matches it. The messages gain filterIsNot.

  * feat(dataviews-core,dataviews-react): matches text lacking an operand

  A text field accepts notContains, spelled field__notContains: it holds
  exactly where contains does not, so a record without a value, or with a
  value that is not text, matches it. The messages gain filterNotContains.

  * feat(dataviews-core,dataviews-react): matches text that ends with one

  A text field accepts endsWith, spelled field__endsWith: the value ends
  with the operand once both are folded. The text field's documentation
  now names its six operators, and the messages gain filterEndsWith.

  * feat(dataviews-core): offers the operators a source declares

  listOfferedOperators(definition, capabilities) answers which operators
  a control may offer on one field: those its kind accepts that the
  source declares for it, in the kind's order, typed by the definition's
  kind. It is exported from ./bindings, so every control lists a field's
  operators by the same answer. FieldKindOperators, each kind's
  operators at the type level, is exported from the root, so a binding
  names a kind's operators without restating them.

  * feat(dataviews-react): answers the new text operators in the mock API

  The story machine endpoints read every text operator on the name: the
  REST endpoint under name__<operator> and the GraphQL endpoint under the
  matching where member. Each backend matches is, contains, startsWith and
  endsWith its own way, an escaped LIKE pattern or a plain string test,
  and both answer isNot and notContains as the complement of is and
  contains. Both machine sources declare the six. Its text type is the
  core text kind's operators, and the four readers and matchers it changes
  are now measured, at full coverage.

  * test(dataviews-react): pins text semantics against a shared corpus

  The operator corpus gains cases for is, isNot, notContains and endsWith:
  case folding, literal percent signs and underscores, non-ASCII text, a
  number that is not the text of its digits, and records without text,
  which every negation matches. Each case runs through the array source
  and both mock endpoints, which must agree.

  * feat(dataviews-core): declares display units on number fields

  A number field may declare units: the base unit its records, sources,
  the wire, facets and limits use, and the display units a value may be
  typed in, each with its factor. A typed value such as 16 GiB is read in
  base units, the symbol matched case-insensitively and the digits scaled
  exactly, so 4.03 kB is 4030, and a filter input and a submitted form
  read it alike and the link is written back in base units. A schema
  refuses units it could not read back: no base unit of factor 1, a symbol
  that is empty, holds a space, starts as a number does or repeats another
  case aside, or factors that are not positive and ascending. Text on its
  way to a value, 16 G, is incomplete rather than wrong, and a whole
  symbol the field does not have is refused, naming the units it has; on
  the wire, a trailing space ends a value, and text still incomplete is
  refused as no whole value.

  * feat(dataviews-core): matches list-valued choices by element

  A choices field may declare multiple: true when a record holds a list of
  options. isAny then matches a list holding any operand, isNone a list
  holding none of them, an empty list included, and two isAny conjuncts
  ask for both. A facet over the field counts each record once under every
  option its list holds.

  * feat(dataviews-core,dataviews-react): words the new filter controls

  The messages gain the words Filters' new controls read by: filterMatch
  names the choice of how a text input matches, presenceAny, presenceSet
  and presenceUnset name a presence field's three choices,
  filterHasValue and filterHasNoValue name a presence restriction in a
  phrase, and filterInUnit adds the base unit to a bound's name. The
  French story record carries each.

  * feat(dataviews-react): edits the new text operators in Filters

  A text field's control is one input and, once scripts run, a select of
  how it matches: the operators listOfferedOperators answers for the
  field, starting on contains where it is declared. Choosing another
  renames the input, and moves text that stands to the new operator in one
  step; focus follows the choice to the control the text lands in. Each
  operator text stands under keeps a control of its own, and none can take
  another's. Every Filters control asks listOfferedOperators whether its
  operator is declared, and names its operator from one table. The REST
  and GraphQL stories show the name filtered every way.

  * feat(dataviews-react)!: filters presence either way

  A presence field's control is a group of three radios, Any, Has a value
  and Has no value, named as the wire spells presence, each value the one
  the encoder writes: choosing either restriction applies isSet with true
  or false, and Any removes it, submitting no clause before scripts run.
  Arrow keys choose each radio they reach, so a group Any leaves without a
  restriction stays while focus is inside it, and Filters keeps it where
  it stands meanwhile; it leaves once focus does. The count beside Has a
  value is the facet's, and each choice's label is at least one row tall,
  so the radios are targets of that size. A further presence conjunct
  reads as a phrase: Owner has no value.
* DataViews.Filters renders a presence field as a group
  of three radios, Any, Has a value and Has no value, all named
  field__isSet with the values "", true and false, in place of one
  checkbox.

  * feat(dataviews-react): names a bound's base unit in Filters

  A bound on a number field with units is a plain text input named with
  its base unit, Memory from (MiB), so a touch keyboard offers letters
  too, and it reads a value typed in any display unit: 16 GiB applies
  16384. A further bound on the field names the base unit the same way.
  Before scripts run, the same text submits and the decoder reads it
  alike.

  * docs(dataviews-react): adds stories for the new operators

  The New Operators story filters six spare machines by a host that does
  not contain db and ends with .com, memory of at least 8 GiB read in
  MiB, two tags asked for at once, and an owner either way. The Presence
  Outside The Primary Filters story restricts the owner where only the
  host is primary. The No JavaScript, memory: Filters story shows the new
  controls as a server renders them under the memory default, never
  hydrated, and as a page with scripting disabled shows them: no Clear
  button, the Apply filters submit shown. The axe sweep checks New
  Operators once played and the others as rendered. A keyboard pass
  reaches each control by Tab: it moves through presence's choices by
  arrow key, onto Any too where the control shows only for its
  restriction, narrows the rows as text is typed, follows text an arrow
  key moves past a taken operator, and clears one further restriction
  alone. The keyboard walk counts a radio group as one stop, as the
  browser tabs to it.

  * docs(dataviews-core,dataviews-react): documents the new operators

  The core README names the text operators, presence either way, number
  units, list-valued choices and listOfferedOperators, and the wire's true
  and false spelling of presence. The Filters recipes describe the text
  input's select, the presence radios, a bound's base unit, and the new
  operators story.

  * test(dataviews-core): pins the arity of presence and the text operators

  * fix(dataviews-react): speaks the story's words in the new Filters stories

  * test(dataviews-react): pins the French words of the new filter controls
* DataViews.SavedViews no longer takes aria-busy; its
  picker and commands sit inside .controls.

  * test(dataviews-react): pins the virtual body as busy until measured

  Red rows: the body is busy until each mounted row is measured, busy
  again for the rows a scroll mounts, not busy once a correction lands,
  and never busy where nothing can measure.

  * feat(dataviews-react): marks the virtual body busy until rows measure

  useVirtualRows reports measuring while a mounted row awaits its first
  measurement or a correction is due, never without a ResizeObserver.
  The virtual body sets aria-busy from it.

  * test(dataviews-core): fakes the clock through installFakeClock

  Every test that drives the write delay or the date fakes the clock
  through installFakeClock, which restores it as the test ends, in place
  of its own useFakeTimers call and afterEach restore.

  * test(dataviews-core): names the transport harness createHarness

  The router transport suite's harness is createHarness, a factory named
  by its verb.

  * test(dataviews-core): waits on states through waitForState

  The restored-width case and the router transport cases wait through
  waitForState in place of their own subscribe-and-resolve promises.

  * test(dataviews-react): renders saved views at rest

  The saved-views cases mount through renderAtRest, which waits until
  nothing in the render is busy.

  * test(dataviews-react): waits on every answer in the messages suite

  The messages suite waits through waitForState on the requests and the
  busy marks it hears, in place of a poll under a raised ceiling.
  RequestsRead, which only it read, is deleted.

  * test(dataviews-react): waits on deliveries, never a raised ceiling

  The story-source cases and readFailureReason read their delivery
  through awaitDelivery, which resolves on the delivery itself.
  DELIVERY_WAIT, the raised polling ceiling they shared, is deleted.

  * test(dataviews-react): gates the mock answer behind a deferred

  The REST handler holds each answer behind a gate the test releases,
  so the order of the two requests is shown without a delay.

  * test(dataviews-react): fakes the clock through installFakeClock

  The announcer cases, their regressions and waitForFrames' own test
  fake the timers a bare useFakeTimers did through
  installFakeClock("every"), which restores them as the test ends, in
  place of an afterEach restore. fakeAnnouncerClock fakes its timeouts
  through installFakeClock too.

  * docs(dataviews-react): names the REST-backed decorator by its verb

  The chart stories' decorator withRestBackedRoot is wrapInRestBackedRoot:
  `with` names a higher-order component, and a decorator wraps a story.

  * docs(dataviews-react): waits on answers in the server-backed plays

  Each play that waits after a request first waits on answerBehind,
  which resolves once the mock endpoint has answered behind it. The
  chart plays drop their raised find timeouts.

  * docs(dataviews-react): waits on the measured body in a story

  The variable-height play waits until the body is no longer busy, so
  every mounted row is measured and the scroll corrected, in place of
  two fixed pairs of animation frames. It then checks that the first
  visible row is the one it read before.

  * test(dataviews-react): fakes the clock in the query bar suites

  The QueryInput, StopClaim, QueryBar and query bar session suites run
  the task they wait for on a faked clock.

  * test(dataviews-react): drops raised timeouts from the slow suites

  The bundle-isolation cases and the query bar's axe sweep run under the
  package's own test timeout.

  * test(dataviews-react): waits on resize reports in keyboard journeys

  Two keyboard journeys that waited two real frames wait instead for the
  bar's or the field's size to reach its observers, through
  waitForResizeReport; M1d then checks the width the bar decides from is
  still below its threshold, BAR_NARROW_REM, pinned to the bar's own.

  * docs(dataviews-react): waits on the field closing in a QueryInput play

  The LeaveToThePage play waits on its field closing, not on a clock.

  * chore(dataviews-core): bans clock waits in tests

  Nested Biome configs in the package's src and testing folders deny
  setTimeout, setInterval, requestAnimationFrame and the timers modules'
  timers in tests and the testing helpers. A GritQL plugin rejects a
  timeout or interval option on a wait or an assertion; a number limit
  on vi.waitFor or vi.waitUntil; a test's, suite's or hook's own
  timeout; a timeout in vi.setConfig or defineConfig; a timer inside a
  new Promise; and useFakeTimers. installFakeClock, which fakes the
  clock on purpose, and the helper test that drives it carry an inline
  biome-ignore saying why. The package root config stays as webarchitect
  requires it.

  * chore(dataviews-react): bans clock waits in tests

  Nested Biome configs in the package's src and testing folders deny
  setTimeout, setInterval, requestAnimationFrame, msw's delay and the
  timers modules' timers in tests, stories and the testing helpers.
  A GritQL plugin rejects a timeout or interval option on waitFor,
  waitUntil, poll, waitForElementToBeRemoved, a find query,
  waitForFunction, waitForSelector or an assertion; a number limit on
  vi.waitFor or vi.waitUntil; a test's, suite's or hook's own timeout;
  a timeout in vi.setConfig, defineConfig or configure; an
  asyncUtilTimeout assignment; setDefaultTimeout,
  setDefaultNavigationTimeout, a test's setTimeout and test.slow; any
  waitForTimeout; a timer inside a new Promise; and useFakeTimers. Each
  testing helper that fakes a clock or polls a frame on purpose, and each
  helper test that drives one, carries an inline biome-ignore saying why.
  The package root config stays as webarchitect requires it.
* DataViews.Settings is DataTable.SettingsMenu:
  settings={<DataViews.Settings />} is now
  settings={<DataTable.SettingsMenu />}.

  * test(dataviews-react): pins a table with its own settings as a tab stop

  Before scripts run, settings other than DataTable.SettingsMenu draw
  no link, so the table should stay a tab stop. Marked as an expected
  failure.

  * fix(dataviews-react): leaves a table with its own settings a tab stop

  Only DataTable.SettingsMenu draws links before scripts run, so only
  it keeps the table off the Tab order; other settings leave the table
  a tab stop.

  * test(dataviews-react): pins a disabled settings trigger before scripts

  With no location before scripts run, the settings cell keeps a
  disabled, named button and no link, which the stylesheet shows only
  once scripting can drive it.

  * fix(dataviews-react): draws a disabled settings trigger before scripts

  With no location before scripts run, the settings cell draws a disabled
  button named Table settings, where it drew nothing before, keeping the
  cell's place. The stylesheet shows it only under
  `(scripting: enabled)`. The WithoutALocation story shows the button
  once scripts run.

  * feat(dataviews-core,dataviews-react)!: keys table settings by table id

  A table's column order, hidden columns and widths are kept under its
  id, URI-encoded so any id fits: table.<id>.order, table.<id>.hidden and
  table.<id>.width.<column>, in the presentation, in saved views and in
  links. DataTable takes a stable id, required with settings. A table
  without one keeps its arrangement for the mount. A saved view keeps
  its tables' keys alone. The bindings export createMemoryPresentation,
  a presentation in memory alone. A link's settings replace a table's
  keys however they were spelled.
* DataViewsMessages requires chartPending, chartFailed
  and chartRefreshFailed; a full record must add them.
* DataViewsMessages requires columnsPending; a full
  record must add it.
* ds data-table-row-group (header, body, virtual) and
  the header row's ds data-table-row are gone; header, row,
  ds data-table-body and the root's bounded replace them, and
  VirtualBody's styles.css is removed.

  * test(dataviews-react): pins the header's reason and its late handle

  Pins today's header cell: a refusal's reason is a plain span in the
  cell, and before scripts run nothing holds the resize handle's place.

  * fix(dataviews-react): shows a refusal's reason as a manual popover

  The reason is a popover="manual" element, shown on its header cell in
  the top layer and placed below it with position-area. Where anchor
  positioning is unsupported it stands in the cell instead. It hides
  while the column's menu is open, while an edge is placed, or when it is
  empty. Before scripts run, a resizable column keeps its handle's place;
  without scripting it keeps none.

  * refactor(dataviews-react): reads table lengths from a component tier

  The root binds every length its parts read once: spacing from the
  @canonical/styles scale, and strokes, sizes and z-index through marked
  shims over semantic tokens not yet in design-tokens, under a root that
  isolates its stacking.

  * test(dataviews-react): pins that a body cell skips a same-props render

  Pins today's memoised body cell: drawn again by its row with the same
  props, it renders its value once.

  * refactor(dataviews-react): gives the table's parts their own types

  ScopedDataTableProps moves beside ScopedDataTable, and DataTable's
  types stop re-exporting DataTableVirtualization, which the barrels now
  take from the shared virtualization types. BodyCell and TableBody are
  memo parts declared with const, and the virtual body asserts its root.

  * refactor(dataviews-react): moves the shared table parts to common/

  ScopedDataTable, the parts, hooks and sheet it draws the table with
  move to _work_in_progress/common, which DataTable and
  DataViews.DataTable both import through its barrel. DataTableColumn
  and DEFAULT_SIZING sit in the parts' common/, so no part imports its
  parent.

  * docs(dataviews-react): gives the table's parts their summary and scope

  DataTable copies its block's summary and names
  ds:apps.pattern.datatable. Each part's TSDoc is its summary or one
  short sentence. Private parts drop the consumer import line and
  ScopedDataTable its [@implements](https://github.com/implements). StatusRow names its drafted block.

  * build(dataviews-core,dataviews-react): gates coverage in test:coverage

  Both packages run vitest without coverage in test, and gate the 100%
  thresholds in test:coverage (vitest run --coverage), which the root
  test:coverage target reaches.

  * test(dataviews-react): counts renders with pass-through spies

  Regressions 0014, 0054 and 0075 counted renders through hand-written
  wrappers. Each now spies the real component and counts its calls: 0014
  and 0054 with vi.fn over the real module export, 0075 with vi.spyOn on
  the real memo's drawing, so the memo under test is the shipped one, not
  a copy in the wrapper.

  * test(dataviews-react): prefixes regressions 0065 to 0076

  Their top describe now reads "regression NNNN — <slug words>", as
  0001 to 0064 and 0122 on do, so a failure names its registry entry.

  * test(dataviews-react): renders regressions 0005 and 0058 through parts

  0005 imported the saved views' private NameForm, and 0058 the table's
  private useColumnManagement. 0005 now drives DataViews.SavedViews over a
  view store in memory, with another tab renaming the clashing view. 0058
  renders DataTable and counts the open menu's renders with a pass-through
  spy, with a hide that changes the column's offers as a control.

  * test(dataviews-react): moves the sweep's controls beside findEnglish

  the-sweep-catches-english was a unit suite of testing/findEnglish.ts in
  the integration folder. Its five cases join findEnglish.test.ts, under
  its one describe.

  * test(dataviews-core): gives test helpers verbs and reads with .at()

  Test-local helpers named for their result (slice, window, harness,
  counted) now start with a verb. Bracket reads of arrays in tests use
  .at(), or a destructure where the read is a fixed tuple. The commit
  also drops the UNKNOWN and adapter they left unused.

  * test(dataviews-react): gives test helpers verbs and reads with .at()

  Test-local helpers named for their result (deliveries, checkbox,
  largeTable, tracks) now start with a verb. Bracket reads of arrays in
  tests use .at(), item() on a NodeList, or a destructure on a tuple.

  * test(dataviews-core,dataviews-react): wraps each suite in one describe

  Eight suites that held several top-level describes now hold one, named
  after the module. Re-indent only: read it with -w.

  * test(dataviews-core,dataviews-react): names inner describes by topic

  The describes the wrap nested no longer repeat their suite's name;
  each names what it groups.

  * refactor(dataviews-core,dataviews-react): imports the testing barrels

  Tests import the testing helpers through one barrel per package.
  Core tags the names its ./testing entry now exports as experimental.
  vitest.setup.ts imports directly: the barrel bound mocked modules.
* eleven members are renamed. refusals is listRefusals,
  applicability is readApplicability, recordType is readRecordType, the
  Relay source's operation and connection are buildOperation and
  readConnection, RowModel's byId is findRecord, Schema's predicateFor is
  buildPredicate, ColumnLayout's effective is readEffective,
  QueryCommands' command is applyCommand, useVirtualRows' refFor is
  readRowRef, and the rowLabel prop is getRowLabel. DataViews.Actions is
  DataViews.ActionBar and DataViewsActionsProps is
  DataViewsActionBarProps; the action bar renders a fieldset, so its ref
  and native props are an HTMLFieldSetElement's.

  * refactor(dataviews-react): lets the remaining stories take their words

  The cards, charts, tutorial, composition and saved-views stories pass a
  messages arg on to the roots and parts they build.

  * test(dataviews-react): speaks through the messages prop, not a mock

  Each story gets token messages as its messages arg; the bindings mock
  goes.

  * refactor(dataviews-react): declares the table's memo parts with const

  Row and VirtualBody become memo over a const, with [@implements](https://github.com/implements). The
  touched table and virtualization files get verb names, at() and [@note](https://github.com/note).

  * refactor(dataviews-core): fixes reads and names in touched tests

  Index reads become at() or destructuring, local helpers take verb names,
  and test-only types move to testing/types.ts.

  * refactor(dataviews-react): fixes reads and names in touched tests

  Index reads become at(), elementAt() or destructuring, local helpers
  take verb names, and test-only types move to testing/types.ts.

  * refactor(dataviews-core): wraps each touched core test in one describe

  One top-level describe names each file's subject; the old ones nest
  under it, at most two levels deep. Read with -w.

  * refactor(dataviews-react): wraps each touched test in one describe

  One top-level describe names each file's subject; the old ones nest
  under it, at most two levels deep. Read with -w.
* PaginationBar's .leading and .trailing regions are
  .sizing and .paging.

  * test(dataviews-react): pins native props on the frame's parts

  Each card, chart and shared part takes native props on its root; the
  drawings gain one. Marked failing until the parts take them.

  * feat(dataviews-core): exports FacetValue

  One value of a values facet, which a renderer drawing it reads, joins
  the package root.

  * refactor(dataviews-react): gives the cards and charts their own roots

  Each drawing holds its figure and its table in one root, the bar drawing
  reads core's FacetValue, the chart narrows a range without casts and the
  cards drop an unused import.

  * fix(dataviews-react): passes native props to the frame's parts

  Each card, chart and shared part spreads native props on its root,
  merging its class; the failing rows pinning them now pass.

  * docs(dataviews-react): names the blocks the frame's parts implement

  The parts carry [@implements](https://github.com/implements), the effectful roots and hooks an [@note](https://github.com/note), and
  the own props their docs.

  * docs(dataviews-react): writes the cards anatomy in the DSL's shape

  The cards' anatomy takes the DSL schema's node and edge shape.

  * chore(dataviews-react): keeps unexported prototypes out of the build

  The package build starts from its two entry points, and the DataViews
  root imports each part from its own folder, so the cards, charts and the
  renderer tutorial are no longer emitted.

  * refactor(dataviews-react): gives the work in progress one barrel

  The work in progress gains an index naming what the package exports, and
  the library barrel routes through it.

  * refactor(dataviews-core,dataviews-react)!: names the members with verbs

  Public and internal members start with a verb. Internal renames:
  readRejection, runAfterStart, the size index's readSize, readOffset and
  findPosition, readDestination, and the manual source's readLatest.
* PaginationBar's tokens are set on the bar, not :root;
  retune them on .ds.data-table-pagination-bar.

  * test(dataviews-react): pins the bar's mark before and after hydration

  Marks the client row as failing: the bar's root carries no hydration
  mark, so a stylesheet can only hide its submits under the media query.

  * fix(dataviews-react): keeps the bar's submits until the page hydrates

  The bar marks its root once hydrated, and the stylesheet hides the
  baseline submits on that mark, not under the scripting query.

  * test(dataviews-core): checks that each public name is experimental

  Reads each entry point's names to their declarations' TSDoc. The
  ./bindings row fails: areFieldFacetsEqual carries no tag.

  * docs(dataviews-core): marks areFieldFacetsEqual experimental

  Tags the last name ./bindings exports without the tag. The query
  commands already carry it.

  * test(dataviews-react): checks that each public name is experimental

  Reads the root's names and the DataViews members' TSDoc. The members
  row fails: no member assignment carries the tag.

  * docs(dataviews-react): marks the DataViews members experimental

  Tags all eight member assignments.

  * test(dataviews-core): pins the untested query and filter helpers

  Adds a colocated test for nine helpers of the query, filter and
  collection domains.

  * test(dataviews-core): pins the provider's untested parts

  Adds a colocated test for five provider files.

  * test(dataviews-core): pins the source, row, schema and result helpers

  Adds a colocated test for nine helpers. The calendar-date describe
  leaves the instant reader's test for its own file.

  * test(dataviews-core): pins the presentation and views helpers

  Adds a colocated test for eight helpers.

  * test(dataviews-core): pins the wire and storage helpers

  Adds a colocated test for five helpers.

  * refactor(dataviews-core): reads arrays through at() and the assertion

  Bracket reads become .at() or entries(), asserted where the index is
  proved; the row scopes compare their ids with areListsEqual.

  * refactor(dataviews-core): reads the size tree and the comparator safely

  The size index's single reads and the comparator use .at(); the tree's
  loops keep proved typed-array reads, as pragma-core[#188](https://github.com/canonical/pragma-web/issues/188) allows.
  Sorting 10^5 rows on two terms costs about 8% more (125 to 135 ms).

  * refactor(dataviews-core): returns decode issues instead of pushing them

  The decode helpers return their value with the issues reading it raised,
  in place of pushing into the caller's arrays.

  * refactor(dataviews-core): gives three long functions one job each

  readLocation, the Relay publish and refusalsOf hand their parts to
  functions of their own.

  * refactor(dataviews-core): names the core's internal helpers with verbs

  Internal helpers start with a verb, the two change listeners become
  handlers, and refusalsOf becomes listQueryRefusals.

  * refactor(dataviews-core): moves the provider registry into its reader

  The weak registry leaves the constants for readProviderRegistry, which
  the provider's register and read helpers call.

  * docs(dataviews-core): notes impure factories and documents the stores

  Stateful factories carry an [@note](https://github.com/note), the IndexedDB shapes are documented
  and [@seam](https://github.com/seam) tags are plain.

  * refactor(dataviews-core): routes sibling domains through their barrels

  The memory presentation store joins its domain's barrel, which its one
  outside importer now reads.

  * test(dataviews-react): pins the story decorators and story code

  Adds tests for the decorators, the consumer code, the GraphQL query and
  the French record, which now count toward coverage.

  * refactor(dataviews-react): gives each story decorator its own file

  Each decorator is its file's default export under storybook/decorators/,
  with its test; stories import them from the barrel. Touched stories take
  verb-named helpers and .at() reads.

  * refactor(dataviews-react): gives the story code one export shape

  showConsumerCode and the French record are each their file's one default
  export; their tests and stories follow. MachinesQuery stays a cast
  const.

  * test(dataviews-react): pins that the REST story source reads records

  Marks a row as failing: a machine of another shape still reaches the
  page.

  * refactor(dataviews-react): keeps one machine shape in tests and stories

  Tests take the story Machine and FacetValue; the story rows are named
  storyMachines beside a machines barrel, and the mock sources stop
  casting.

  * refactor(dataviews-react): wraps the stories in one machine root

  withMachineRoot builds a story's machine provider and root as a
  decorator; the stories that rebuilt the root take it. SavedViews keeps
  its own roots.

  * refactor(dataviews-react): gathers local test types and helpers

  43 of 48 test-local types move to testing/types.ts or core names; 5 read
  local values and stay. 6 helper copies become answerFacetValues and
  answerLiveRequests, each with its test.

  * test(dataviews-react): pins the remaining story helpers

  Gives each story helper the coverage config left out a colocated test,
  and measures them.

  * test(dataviews-react): pins the remaining test helpers

  Gives each testing/ helper the coverage config left out a colocated
  test, and measures them. The request watch takes Promise.withResolvers.

  * refactor(dataviews-react): lets root and part stories take their words

  The machine root and the stories that build their own roots or
  standalone parts pass a messages arg on when set; with none, each
  renders as before.

  * test(dataviews-react): pins the DataViews parts' untested code

  Adds a colocated test for nine DataViews parts and hooks and for the
  filters' constants, and widens the choices filter's test.

  * refactor(dataviews-react): renames the root's provider and types it

  Provider.tsx's default is Provider, cast to the new DataViewsComponent,
  whose members carry their docs; the state hook returns the context
  value. The experimental check reads the members from that type.

  * test(dataviews-react): pins the saved-views dialogs

  The name and delete questions open as modal dialogs from their commands,
  and a name of only spaces is refused natively; jsdom gets stand-ins for
  dialogs and invoker commands.

  * fix(dataviews-react): asks for view names and deletions in dialogs

  Save as, Rename and Delete open modal dialogs through invoker commands,
  closed by Cancel or Escape; a name of only spaces fails its pattern, and
  Cancel now comes before Delete view.

  * refactor(dataviews-react): names the action bar after its block

  The part and its folder are ActionBar, after the block it implements.

  * refactor(dataviews-react): meets the class, prop and doc rules in parts

  Parts carry [@implements](https://github.com/implements), internal ones without an import line;
  effectful hooks and parts carry a [@note](https://github.com/note), and the hooks' provider props
  are documented.

  * test(dataviews-react): pins the shared hooks, contexts and helpers

  Adds a colocated test for fifteen shared files, and pins the value hook
  called with an inline select and isEqual.

  * test(dataviews-react): pins the table row

  Adds the row's colocated test.

  * refactor(dataviews-react): declares the memo components with const

  Seven memoised parts become const arrows, their TSDoc on the
  declaration, and leave the allowlist.

  * refactor(dataviews-react): shares the bar's focus rescue as a hook

  The pagination bar's stranded-focus handling becomes useFocusRescue,
  which hands the focus to a fallback control.

  * refactor(dataviews-react): types the shared hooks' arguments

  Every shared hook taking arguments gets a Props type, its members
  documented; the value hook's two overloads read their arguments from its
  Props type.

  * feat(dataviews-react): exports the public hooks' props and results

  The root exports UseDataViewsCellProps, UseDataViewsValueProps and
  UseDataViewsValueResult, beside UseDataViewsCellResult.

  * refactor(dataviews-react)!: names the bar's regions by their purpose
* retryViews is refreshViews, deselectRows is
  clearSelection, selectionActions is actionBar, and arrangementUnsaved
  is presentationUnsaved.

  * test(dataviews-core): pins an ordering worded from its terms

  Pins, failing until the fix, an ordering worded from the terms as
  sortTerm words them.

  * fix(dataviews-core,dataviews-react)!: words sort terms before the order

  sortApplied and sortDefaulted take each term as sortTerm words it, so
  a term reads the same in the panel and in the announcement, and a
  translation words a term in one place.
* sortApplied and sortDefaulted take readonly string[]
  in place of SortTermWords[]; the SortTermWords type is removed.

  * feat(dataviews-core,dataviews-react)!: adds the chart's status messages

  chartPending, chartFailed and chartRefreshFailed word a chart's own
  facet, never its rows, and the chart says them in place of the rows'
  status messages; the two failures take { reason }, as a new message
  takes named facts. The French story record words them too.
* sortPrecedence, columnShown, columnMoved, sortTerm,
  filterInUnit, filterAlso, clauseRefused, filterRefused, operatorShown,
  queryCleared, recordCount, clauseAdded, clauseChanged, clauseRemoved,
  rowsShown, viewRefused, viewConflicted, viewUnreadable, viewFailed and
  rangeChartSummary take one object: rowsShown(first, shown, total) is
  now rowsShown({ first, shown, total }), and so on for each.

  * refactor(dataviews-core,dataviews-react)!: renames four message keys

  Each key now follows the record's naming rule: a command is its verb
  and object, a place its noun, a state its subject and condition.
* the keys table.order, table.hidden and table.width.*
  become table.<id>.order, table.<id>.hidden and table.<id>.width.*, in
  the store and in links, and old keys are not migrated: a stored view
  is read without them. A saved view keeps only table.<id>.* keys, on
  save and on read; a table without an id keeps its arrangement for the
  mount alone. A table given settings without an id throws, as does an
  id holding a lone surrogate. createSchema refuses a field named as a
  table's order or hidden parameter, and decodeQuery reserves those
  parameters. resolveColumnArrangement takes the table's id first, as
  resolveColumnArrangement(table, columns, presentation); hideColumn,
  showColumn, moveColumn, resetColumnArrangement, spellColumnArrangement
  and createColumnLayout take table.

  * test(dataviews-react): pins column changes held for a linked view

  While the view a link opened is still being listed, or its listing
  failed, a header's menu says why first and disables every change, and
  no resize handle is drawn, its place kept.

  * feat(dataviews-core,dataviews-react)!: holds columns for a linked view

  While the view a link opened is still being listed, or its listing
  failed until a refresh, a change to the columns would land beneath that
  view's arrangement. A table keeping its arrangement in the provider's
  presentation says why first, in the settings menu and the header menus
  (columnsPending), and holds every column change and resize until the
  view is shown; a resizable header keeps its handle's place meanwhile.
  The French story record words columnsPending too.
* the messages record loses filterIsAnyOf,
  filterIsNoneOf, filterIs, filterIsNot, filterContains,
  filterNotContains, filterStartsWith, filterEndsWith, filterHasValue and
  filterHasNoValue, and operatorSpoken. Filters names each control from
  operatorPhrase, and its bounds from filterFrom and filterTo as before.
  queryClause takes named facts, { phrase, values }, the phrase being
  operatorPhrase's. English reads as it did, and every control's name
  still holds the words it shows. English operatorShown reuses the spoken
  words where an operator has no symbol, as the French story record does.

  * test(dataviews-react): pins the French words of the query bar

  * refactor(dataviews-react): memoises QueryBarChip over an arrow function

  * fix(dataviews-react): speaks the story's words in the QueryBar stories
* the settings menu's stylesheet and its
  --data-table-settings-menu-* tokens are gone, and the header menu's
  trigger is `ds data-table-header-menu`, not `.menu > .trigger`. A
  reader in the open settings menu as scripts take over keeps focus in
  the menu, on the same item, where it moved to the menu's button before.
  Before scripts run, a disabled item and a column's always-shown note
  are hidden.

  * fix(dataviews-react): lets the cards' title fill their header

  The cards' title takes the header's room, so it starts beside the
  checkbox and the header keeps its own alignment, with no override of
  it.

  * fix(dataviews-react): sets the name input's error on its own channel

  A name the collection refuses colours the input chrome's bottom border
  through the form layer's error channel, as a Field in error does, in
  place of restyling the input inside it. The name form gets its own
  sheet, which lays it out and sets that channel on itself.

  * test(dataviews-react): pins the pagination bar's Dense modifier

  An expected failure marks the bar's root taking `dense` after its base
  class, as the table's does.

  * fix(dataviews-react)!: sets the Dense modifier on the pagination bar

  The bar's root carries `dense`, so its selects and icon buttons take the
  dense cell, and its overrides of the form layer's input tokens go. The
  dropdown now takes SelectInput's own chrome: no SelectInput modifier
  draws it borderless, a gap sent to the design owners.
* the table renders table, thead, tbody, tr, th and td in
  place of divs with ARIA roles, and its ref and native props are a
  table's. Selectors on its roles or on div elements, and the virtual
  body's ds data-table-gap rows, no longer exist.

  * test(dataviews-react): pins the selection column a server draws

  Pins today's server markup of a selectable table: rows carry
  aria-selected, and every checkbox is enabled before scripts run.

  * fix(dataviews-react)!: tints a selected row through aria-selected

  The stylesheet tints a selected row by aria-selected, not a copied
  class. Until scripts run, rows carry no aria-selected and the
  checkboxes draw disabled, since selection does nothing yet. The status
  row is its own part, its outcome a data-status state (pragma-core[#127](https://github.com/canonical/pragma-web/issues/127)).
* two predicates at one field and operator now both
  restrict; canonical form used to keep only the last.

  * feat(dataviews-core): addresses a conjunct by its ordinal

  `PredicateRef` names a conjunct by field, operator and `nth`.
  `setPredicate` and `removePredicate` take an optional `nth`, and
  `editPredicates` removes and adds conjuncts in one transition.

  * feat(dataviews-core,dataviews-react)!: moves a set in one edit

  The set move goes through `editPredicates`, so `replaces` and
  `SetOperator` leave the command and the host. The button and the
  no-script link still arrive at the same place.
* useDataViewsValue(channel, select, isEqual) is now
  useDataViewsValue(channel, { select, isEqual }); UseDataViewsValueProps
  is [channel, { select?, isEqual? }?].

  * refactor(dataviews-react): passes optional hook inputs as options

  useMessages takes the application's messages as { messages }, and
  useMergedRef takes the part's attach positionally and the caller's ref
  as { ref }: required inputs positional, optional ones in a trailing
  options object.

  * refactor(dataviews-react): passes hooks their required inputs in order

  Every internal and story hook that took one props object takes its
  required inputs positionally and its optional ones in a trailing
  options object, each props type a labelled tuple, the DropdownButton
  stand-in's included. The story hooks move to storybook/machines/hooks.
  Callers, tests and stories follow.


# [0.47.0](https://github.com/canonical/pragma-web/compare/v0.46.0...v0.47.0) (2026-11-14)

**Note:** Version bump only for package @canonical/dataviews-react





# [0.46.0](https://github.com/canonical/pragma-web/compare/v0.45.0...v0.46.0) (2026-11-13)

### Features

* **dataviews-core,dataviews-react:** adds DataViews ([#1548](https://github.com/canonical/pragma-web/issues/1548)) ([dd976ec](https://github.com/canonical/pragma-web/commit/dd976ecaff89c1a322f95dc3c41e942c3853f74b))
* **dataviews-react:** groups the stories under DataViews and adds DataChartWithTable ([#1550](https://github.com/canonical/pragma-web/issues/1550)) ([de1eb56](https://github.com/canonical/pragma-web/commit/de1eb5660597096916783ce568fa1aaea5f09332))
