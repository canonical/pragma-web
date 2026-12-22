# @canonical/styles-ds-global-form

The stylesheets of the form components. `@canonical/react-ds-global-form` and `@canonical/svelte-ds-global-form`
import them, so an application that uses either one installs nothing more.

Each stylesheet has a path of its own, the component's:

```ts
import "@canonical/styles-ds-global-form/subcomponent/TextInput/styles.css";
```

`@canonical/styles-ds-global-form/index.css` holds them all. The input frame and the density rules are still in the
`index.css` of each framework's package. The rules read the tokens of `@canonical/styles`, which the page loads.
