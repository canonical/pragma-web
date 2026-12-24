# @canonical/styles-ds-global

The stylesheets of the global tier's components. `@canonical/react-ds-global` imports them, so an application that uses it installs
nothing more.

Each stylesheet has a path of its own, the component's:

```ts
import "@canonical/styles-ds-global/component/Button/styles.css";
```

The rules read the tokens of `@canonical/styles`, which the page loads.
