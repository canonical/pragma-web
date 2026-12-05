# @canonical/react-ds-global

Universal React components for the Pragma design system. This package provides foundational UI elements that apply across all Canonical web applications: buttons, badges, cards, tooltips, and more.

## Prerequisites

- React 19 or higher

## Installation

```bash
bun add @canonical/react-ds-global @canonical/styles
```

Import the design system's styles **first** in your application's entry, before anything that imports a component:

```ts
import "@canonical/styles";
```

Each component brings its own stylesheet when you import it.

## Usage

Import components by name:

```tsx
import { Button, Badge, Card, Tooltip } from "@canonical/react-ds-global";

function Example() {
  return (
    <Card>
      <Badge>New</Badge>
      <Tooltip content="Click to submit">
        <Button appearance="positive">Submit</Button>
      </Tooltip>
    </Card>
  );
}
```

Components accept standard HTML attributes for their underlying elements. A `Button` accepts all `ButtonHTMLAttributes`, a `Link` accepts all `AnchorHTMLAttributes`, and so on.

## Testing with Jest

The packages are ES modules only, and each component imports its own stylesheet, which a Jest 29 + jsdom
project does not follow without help. Four things are needed:

- **Transform the packages.** `transformIgnorePatterns` excludes `node_modules` from the transformer by
  default, and `@canonical` has to be let back through so that `ts-jest` (with `allowJs`) or `babel-jest`
  reads the ES modules instead of failing on their `export` statements.
- **Stub the stylesheets.** A component imports `./styles.css`; map `\.css$` to an empty module.
- **Map the packages a CommonJS resolver cannot find.** Two packaging shapes break the resolver.
  `@canonical/react-hooks` and `@canonical/ds-types` publish an export map whose only runtime condition is
  `import`, and `@canonical/react-ds-app` publishes no `main` and no `exports` map, only a `module` field.
  Until each is mapped to its `dist/esm` entry, importing it stops the suite with `Cannot find module` —
  `@canonical/react-hooks`, `@canonical/ds-types` or `@canonical/react-ds-app`. Extend the group with any
  other `@canonical` package that fails the same way.
- **Give jsdom a dialog.** jsdom implements `HTMLDialogElement` but not `showModal()` or `close()`, and
  `Modal` opens through `showModal()`, so the two methods are stubbed.

With the stub in `tests/style-stub.js` and the dialog stub in `tests/setup.ts`, the configuration is:

```js
/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "jsdom",
  transform: {
    "^.+\\.(ts|tsx|js|mjs)$": [
      "ts-jest",
      {
        tsconfig: {
          jsx: "react-jsx",
          module: "esnext",
          moduleResolution: "bundler",
          allowJs: true,
        },
      },
    ],
  },
  transformIgnorePatterns: ["/node_modules/(?!@canonical/)"],
  moduleNameMapper: {
    "^@canonical/(react-hooks|ds-types|react-ds-app)$":
      "<rootDir>/node_modules/@canonical/$1/dist/esm/index.js",
    "\\.css$": "<rootDir>/tests/style-stub.js",
  },
  setupFiles: ["<rootDir>/tests/setup.ts"],
};
```

```ts
// tests/setup.ts
if (typeof HTMLDialogElement !== "undefined") {
  const proto = HTMLDialogElement.prototype as any;
  if (!proto.showModal) {
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
  }
  if (!proto.close) {
    proto.close = function (this: HTMLDialogElement, value?: string) {
      if (!this.hasAttribute("open")) return;
      this.removeAttribute("open");
      if (value !== undefined) (this as any).returnValue = value;
      this.dispatchEvent(new Event("close"));
    };
  }
}
```

```js
// tests/style-stub.js
module.exports = {};
```

Vitest needs none of those pieces — no transform list, no stylesheet stub and no mapper — but two settings of
its own. `test.server.deps.inline` keeps `@canonical` out of the externalised `node_modules` that Node loads
directly and that cannot read a `.css` import, and `resolve.mainFields` adds `module`, the only entry field
`@canonical/react-ds-app` publishes. The dialog stub is the same one, and in this repository's own suites it
is declared in the test files that open a modal.

## Modifier Families

Several components accept appearance props that correspond to modifier families from `@canonical/ds-types`:

```tsx
<Button appearance="positive">Confirm</Button>
<Button appearance="negative">Delete</Button>
<Button appearance="caution">Proceed with caution</Button>
```

The modifier classes integrate with CSS custom properties defined in `@canonical/styles`.

## Styles

`@canonical/styles` provides the global design tokens (colour, spacing, typography). Each component in this package co-locates its own component-level tokens in a `styles.css` file next to the component source. These component tokens reference the global tokens from `@canonical/design-tokens` and are included automatically when the component is imported.

### How component CSS reaches the page

Each component module imports its own stylesheet (`import "./styles.css"`), so importing a component is what puts its CSS on the page. A bundler collects those imports into the application's CSS; nothing here is injected at runtime, and there is no stylesheet to link by hand. The consequence is that a component you never import ships no CSS — and that the order a bundler happens to emit the sheets in is not something you can rely on, which is what the cascade layer below is for.

That is what the aggregate below is for. It carries no layer of its own, and its imports are bare: every sheet it imports already opens its own block, so importing one with `layer(…)` would nest it a level deeper instead of placing it.

### The one file to link

Every component stylesheet the package ships is also listed in a single aggregate:

```css
@import url("@canonical/styles");
@import url("@canonical/react-ds-global/index.css");
```

That is the whole file — one `@import` per component stylesheet, nothing else — and what it buys is presence, not position.

Each component imports its own stylesheet from its module, so without the aggregate a component's rules reach the page only when the JavaScript that renders it does. A lazily-loaded route therefore paints before its components' CSS arrives. Linking the aggregate puts every component rule in the entry stylesheet, present from the first paint, so no route can ever render unstyled.

It does not fix where a rule sits in the built sheet. Both copies reach the build — the aggregate's and the component module's — and a minifier that removes duplicates keeps the **last**, which is the module's. Measured on the reference application: the surviving copy of every component rule sits after the application's own CSS, exactly where it sat without the aggregate; all the aggregate leaves ahead of it are the eleven `@media` / `@starting-style` / `:has()` fragments the minifier cannot collapse (1,033 bytes). Order between a component and the application is not settled here and should not be relied on. With the component stylesheets wrapped in `ds.components.global` — the section below — the cascade arbitrates by layer and source position stops mattering at all.

The list is source, not output: it is written by hand, as the repository's constitution asks (an explicit import over a build step that discovers files by naming convention), and `src/lib/index.css.test.ts` fails the build if it stops matching the stylesheets on disk. **Adding a component means adding its line**, alphabetically, in `src/lib/index.css`.

The bytes are already in the bundle either way: the package declares no `sideEffects`, so a bundler that reaches the barrel pulls all 46 sheets in regardless. On the reference build the aggregate adds 1,033 bytes to the minified stylesheet — the residue the duplicate removal leaves — and roughly 96 KB to a build that does not remove duplicates.

The published paths are `@canonical/react-ds-global/index.css` (the subpath the `exports` map names) and `dist/esm/lib/index.css` (the file itself). The manifest also carries it as `style`, which some tools read to find a package's stylesheet without an import — the same field `@canonical/react-ds-global-form` uses for its own.

### What the package publishes, and how to import it

The manifest now carries an `exports` map, which is the list of paths this package answers to:

| Specifier | What it gives you |
| --- | --- |
| `@canonical/react-ds-global` | the components |
| `@canonical/react-ds-global/index.css` | the aggregate stylesheet above |
| `@canonical/react-ds-global/dist/…` | any published file, by its exact path |
| `@canonical/react-ds-global/package.json` | the manifest |

**This is a breaking change for anyone importing by a path the map does not answer.** Before, a package with no `exports` map let a resolver reach any file in the directory and, in most bundlers, guess at the rest — the extension you left off, or the `index.js` inside a folder you named. Two things stop working:

- **A folder instead of a file.** `@canonical/react-ds-global/dist/esm` and `@canonical/react-ds-global/dist/esm/lib/component/Button` used to find the `index.js` inside them. Name the file: `…/dist/esm/index.js`, `…/dist/esm/lib/component/Button/index.js`.
- **Anything outside `dist`.** `@canonical/react-ds-global/README.md`, or any `src/…` path that happened to resolve in a workspace checkout, now fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Those files are not published anyway; `files` has only ever listed `dist`.

Leaving the extension off a real file (`…/Button/Button`) still works in the resolvers we tested, but it depends on the resolver rather than on this package — write the extension.

Importing the package by name, or the stylesheet by its subpath, is unaffected, and that is what nearly every consumer does.
### Every component stylesheet is in `ds.components.global`

Every component `styles.css` in this package is wrapped in one cascade layer:

```css
@layer ds.components.global {
  .ds.my-component {
    /* … */
  }
}
```

`@canonical/styles` declares the order of every layer in one statement, and `ds.components.global` sits near the top of it. Two things follow.

Above it are the other component tiers, which follow the design system's own tier tree, flat: `ds.components.sites`, `ds.components.documentation`, `ds.components.stores` and `ds.components.apps`, and above each of those a sub-tier layer for one product's own components — `ds.components.apps-lxd`, which that package declares itself, first rule in its CSS entry, because the styles package's order statement cannot know a product's name. Flat rather than nested: a nested `ds.components.apps.lxd` would sort *inside* `ds.components.apps` and so lose to every rule written directly there, the opposite of what a product tier needs.

None of those packages is wrapped yet — at the time of writing no stylesheet under `packages/react/ds-app*` or `packages/svelte/ds-app*` carries a layer at all — and wrapping them is being done package by package alongside this one. So today a product tier still beats this package for the opposite reason: it is unlayered, and unlayered beats layered. What the layers guarantee, once those packages land, is that a product tier's rule for a component this package also styles wins by cascade layer rather than by whichever bundle the loader emitted last.

An application's own **unlayered** CSS now beats every rule in this package, whatever the selectors on either side, because unlayered author rules outrank every layered one. That is CSS working as designed, and it is the deliberate escape hatch: an application that needs to override a component writes a plain rule and it wins. An application that does *not* want to win by accident puts its CSS in `@layer app`.

**Rule for contributors:** every component `styles.css` in this package opens with that wrapper. `@keyframes` and the component's own `:root` token defaults go inside it; `@property` and `@font-face` registrations stay outside, above the block. That is a convention, not something the cascade forces: a layer does sort a registration — a higher layer's `@property` or `@keyframes` beats a lower layer's in either source order, and an unlayered one beats both (measured in Chromium 151). Keeping the registrations above the block is what makes them read as what they are, declarations the whole document shares, and puts them where a reader goes to look them up. `@keyframes` going inside the block is the opposite choice, and deliberate: it lets an application tier replace an animation by layer. A sheet this package ships is imported **bare**, never with `layer(ds.components.global)`: it already opens its own block, and the keyword would nest it one level deeper, at `ds.components.global.ds.components.global` — a sublayer that loses to this layer's own rules at any specificity (measured in Chromium 151). `layer(…)` on an import is for a sheet that carries no layer of its own. Never reach for `!important` to win a fight — an important declaration inverts the layer order and cannot be arbitrated by layers at all. The package ships exactly one, `component/Tooltip/styles.css:16`, which strips the margin off whatever a tooltip is attached to; it is a known defect and the component-hygiene change removes it. The `@canonical/styles` README's "Cascade layers" section is the reference for the full order and for what is deliberately left unlayered.

### Components own the box of the natives they render

A component that renders a native element — a `<button>`, an `<input>`, a `<label>` — is responsible for that element's box: its margin, its width, its `min-width`, its `box-sizing`. Anything a component leaves undeclared is filled in by whatever else the host page loads, and on a page that also runs another framework that is a visible bug rather than a default. Declaring the box is being done as its own change; until it lands, treat "the native looks right on our own page" as a weaker guarantee than it sounds.

## Icons

Every icon in `@canonical/ds-assets` is a component named after it: `user` is `UserIcon`, `arrow-down` is `ArrowDownIcon`. Each one carries its own SVG paths, so it draws on first paint, server rendering included, without a request, and only the icons an application imports end up in its bundle. `Icon`, `Spinner` and the components that render an icon need no SVG files.

```tsx
import { UserIcon, WarningIcon } from "@canonical/react-ds-global";

<UserIcon />
<WarningIcon aria-label="Warning" />
```

Icons are decorative by default (`aria-hidden="true"`). Pass an `aria-label` (or `aria-labelledby`) when the icon conveys meaning on its own; it is then exposed as a named `img`. An explicit `role` wins. A component with an icon slot, such as `Button`, takes the icon element: `<Button icon={<EditIcon />}>Edit</Button>`.

Each icon stamps its paths once as a `<symbol>` and draws it with `<use>`. Wrap the application root in an `IconProvider` so that all instances of an icon share the symbol stamped by the first one, and a page that repeats an icon carries its paths once:

```tsx
import { IconProvider } from "@canonical/react-ds-global";

<IconProvider>
  <App />
</IconProvider>
```

Outside a provider, every instance stamps its own symbol.

### Custom icons

An application builds its own icons on `Icon`, the shared base, passing the SVG content as `children`: a 16x16 viewBox and `currentColor` fills. Declare the name in the `CustomIcons` interface of `@canonical/ds-assets` (see its README), prefixed with the product:

```tsx
import { Icon, type IconComponentProps } from "@canonical/react-ds-global";

const MaasClusterIcon = (props: IconComponentProps) => (
  <Icon {...props} icon="maas-cluster">
    <path d="…" fill="currentColor" />
  </Icon>
);
```

To use ids inside the content, pass a function: it receives the symbol id. Prefix every id inside the content with it, so two copies of the symbol never share one:

```tsx
<Icon {...props} icon="maas-cutout">
  {(id) => (
    <>
      <mask id={`${id}-mask`}>…</mask>
      <rect width="16" height="16" fill="currentColor" mask={`url(#${id}-mask)`} />
    </>
  )}
</Icon>
```

### Regenerating the icon components

The components in `src/lib/component/Icon/glyphs/` are generated from the SVG files of `@canonical/ds-assets` by `scripts/generateIcons.ts`. When those icons change, run:

```bash
bun run generate:icons
```

A test fails while the checked-in components differ from what the script produces.

### Icons drawn from CSS

A few stylesheets draw an icon as a CSS mask, such as the `Accordion` caret. Those reference the `@canonical/ds-assets` SVG files **at runtime**, at `/icons/<name>.svg`, so an application that uses them must serve the package's `icons/` directory at `/icons`, for example by copying it into its public directory. If the icons are not served, those affordances appear empty.

## Storybook

Each component includes Storybook stories demonstrating usage patterns and variants:

```bash
cd packages/react/ds-global
bun run storybook
```

## Component Specifications

Component specifications are defined in the [Design System Ontology](https://github.com/canonical/pragma-core/tree/main/packages/semantics/design-system).
