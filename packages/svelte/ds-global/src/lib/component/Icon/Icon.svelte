<script lang="ts" module>
  /** An empty or whitespace-only label provides no accessible name. */
  const hasAccessibleName = (value: unknown): boolean =>
    typeof value === "string" && value.trim() !== "";
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { getIconRegistryContext } from "./iconRegistryContext.js";
  import type { IconProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds icon";

  const {
    xmlns = "http://www.w3.org/2000/svg",
    viewBox = "0 0 16 16",
    icon,
    children,
    class: className,
    role,
    ...rest
  }: IconProps = $props();

  // Icons are decorative by default and hidden from assistive technology.
  // Providing an accessible name (aria-label/aria-labelledby) or an explicit
  // role exposes the icon as a named image instead. An empty label counts as
  // decorative, mirroring the `alt=""` convention on images.
  const isLabelled = $derived(
    hasAccessibleName(rest["aria-label"]) ||
      hasAccessibleName(rest["aria-labelledby"]),
  );

  const instance = Symbol("icon");
  const registry = getIconRegistryContext();
  const ownId = $props.id();

  // Registered during initialisation as well as in the effect below, so the
  // server rendering, which runs no effects, also stamps each icon once.
  registry?.register(
    untrack(() => icon),
    instance,
  );

  // Keeps this instance registered under its current icon name, moving it
  // when the name changes and removing it when the icon unmounts, so the
  // next instance of the icon takes over the symbol.
  $effect.pre(() => {
    const name = icon;
    registry?.register(name, instance);
    return () => registry?.unregister(name, instance);
  });

  // Inside a provider, every instance of an icon shares one symbol, stamped
  // by the first instance. Outside one, each instance stamps its own.
  const symbolId = $derived(
    registry ? `ds-icon-${icon}` : `${ownId}-${icon}`,
  );
  const isLeader = $derived(!registry || registry.isLeader(icon, instance));
</script>

<svg
  {xmlns}
  {viewBox}
  class={[componentCssClassName, className]}
  role={role ?? (isLabelled ? "img" : undefined)}
  aria-hidden={isLabelled || role ? undefined : true}
  {...rest}
>{#if isLeader}<symbol id={symbolId} viewBox="0 0 16 16">{@render children(symbolId)}</symbol>{/if}<use href={`#${symbolId}`}></use></svg>

<!-- @component
The shared base of every icon: renders an icon's SVG content inline, so it
draws on first paint, server rendering included, and needs no request.

The content is stamped once as a `<symbol>` and drawn with `<use>`. Inside an
`IconProvider`, every instance of an icon references the symbol stamped by
its first instance; outside one, each instance stamps its own.

Import the generated component of a `@canonical/ds-assets` icon
(`UserIcon`, `WarningIcon`, …) rather than this base. Build an application's
own icons on it, passing the SVG content as `children`.

Icons are decorative by default (`aria-hidden="true"`). Pass an `aria-label`
(or `aria-labelledby`) when the icon conveys meaning on its own; it is then
exposed as a named `img` element.

`import { Icon, UserIcon } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<UserIcon />
<WarningIcon aria-label="Warning" />

<Icon icon="maas-cluster"><path d="M1 1h14v14H1z" fill="currentColor" /></Icon>
```

@implements ds:global.component.icon
-->
