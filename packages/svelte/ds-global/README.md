# @canonical/svelte-ds-global

Global Svelte components for the Pragma design system. This package provides foundational UI elements for Canonical web applications.

## Prerequisites

- Svelte 5 or higher

## Installation

```bash
bun add @canonical/svelte-ds-global @canonical/styles
```

Import the design system's styles **first** in your application's entry, before anything that imports a component:

```ts
import "@canonical/styles";
```

Each component brings its own stylesheet when you import it.

## Usage

Import components by name:

```svelte
<script lang="ts">
	import { Example } from "@canonical/svelte-ds-global";
</script>

<Example class="my-example">Hello</Example>
```

Components accept standard HTML attributes for their underlying elements. For example, `Example` accepts the attributes of a native `div` element.

## Icons

Every icon in `@canonical/ds-assets` is a component named after it: `user` is `UserIcon`, `arrow-down` is `ArrowDownIcon`. Each one carries its own SVG paths, so it draws on first paint, server rendering included, without a request, and only the icons an application imports end up in its bundle. There are no SVG files to serve.

```svelte
<script lang="ts">
	import { UserIcon, WarningIcon } from "@canonical/svelte-ds-global";
</script>

<UserIcon />
<WarningIcon aria-label="Warning" />
```

Icons are decorative by default (`aria-hidden="true"`). Pass an `aria-label` (or `aria-labelledby`) when the icon conveys meaning on its own; it is then exposed as a named `img`. An explicit `role` wins.

Each icon stamps its paths once as a `<symbol>` and draws it with `<use>`. Wrap the application root in an `IconProvider` so that all instances of an icon share the symbol stamped by the first one, and a page that repeats an icon carries its paths once:

```svelte
<script lang="ts">
	import { IconProvider } from "@canonical/svelte-ds-global";

	let { children } = $props();
</script>

<IconProvider>{@render children()}</IconProvider>
```

Outside a provider, every instance stamps its own symbol.

### Custom icons

An application builds its own icons on `Icon`, the shared base, passing the SVG content as `children`: a 16x16 viewBox and `currentColor` fills. Declare the name in the `CustomIcons` interface of `@canonical/ds-assets` (see its README), prefixed with the product:

```svelte
<!-- MaasClusterIcon.svelte -->
<script lang="ts">
	import { Icon, type IconComponentProps } from "@canonical/svelte-ds-global";

	const props: IconComponentProps = $props();
</script>

<Icon {...props} icon="maas-cluster"><path d="…" fill="currentColor" /></Icon>
```

The content receives the symbol id. Prefix every id inside it with that id, so two copies of the symbol never share one:

```svelte
<Icon {...props} icon="maas-cutout">
	{#snippet children(id)}
		<mask id="{id}-mask">…</mask>
		<rect width="16" height="16" fill="currentColor" mask="url(#{id}-mask)" />
	{/snippet}
</Icon>
```

### Regenerating the icon components

The components in `src/lib/component/Icon/glyphs/` are generated from the SVG files of `@canonical/ds-assets` by `scripts/generateIcons.ts`. When those icons change, run:

```bash
bun run generate:icons
```

A test fails while the checked-in components differ from what the script produces.

## Styles

`@canonical/styles` provides the global design tokens (colour, spacing, typography). Each component in this package co-locates its own component-level tokens in a `styles.css` file next to the component source. These component tokens reference the global tokens from `@canonical/design-tokens` and are included automatically when the component is imported.

## Development

```bash
# Run checks
bun run check

# Run tests
bun run test
```

### Testing

Tests run with Vitest and include:

- Client tests in real browsers (Chromium, Firefox, WebKit) via Vitest browser mode and Playwright
- SSR tests in a Node environment

Playwright browsers must be installed once before running client tests:

```bash
bunx playwright install chromium firefox webkit
```

Use watch mode during development:

```bash
bun run test:watch
```

## Storybook

Each component includes Storybook stories demonstrating usage patterns and variants:

```bash
cd packages/svelte/ds-global
bun run storybook
```

## Component Specifications

Component specifications are defined in the [Design System Ontology](https://github.com/canonical/pragma-core/tree/main/packages/semantics/design-system).
