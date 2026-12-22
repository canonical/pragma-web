# @canonical/styles-ds-app

The stylesheets of the app tier's components. `@canonical/react-ds-app` and `@canonical/svelte-ds-app` import
them, so an application that uses either one installs nothing more.

Each stylesheet has a path of its own, the component's:

```ts
import "@canonical/styles-ds-app/layout/ApplicationLayout/styles.css";
```

`@canonical/styles-ds-app/index.css` holds them all. The rules read the tokens of `@canonical/styles`, which the
page loads.
