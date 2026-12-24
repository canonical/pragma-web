# @canonical/styles-dataviews

The stylesheets of the DataViews components. `@canonical/dataviews-react` imports them, so an application that uses it installs
nothing more.

Each stylesheet has a path of its own, the component's:

```ts
import "@canonical/styles-dataviews/pattern/DataViews/common/renderers/DataTable/styles.css";
```

It holds the stylesheets of the table, its settings menu and the pagination; of the query bar, the query input, the chips, the
filter button and the filter options; of the filters, the search, the saved views and the action bar; and of the small parts they
share.

A stylesheet whose head has a comment titled "The markup this stylesheet expects" names there its root class, its part classes
with their nesting, and the state attributes and classes its rules read. A component in any framework draws that markup, and a
change to one changes the other in the same pull request.

The rule that stops the page scrolling behind the query bar's open sheet starts from the page's root, so it has a file of its own,
`pageScrollLock.css` beside the sheet's stylesheet: a component that renders into a shadow root cannot use it.

The rules read the tokens of `@canonical/styles`, which the page loads.
