# @canonical/styles-dataviews

The stylesheets of the DataViews components. `@canonical/dataviews-react` imports them, so an application that uses it installs
nothing more.

Each stylesheet has a path of its own, the component's:

```ts
import "@canonical/styles-dataviews/pattern/DataViews/common/renderers/DataTable/styles.css";
```

The rules read the tokens of `@canonical/styles`, which the page loads.
