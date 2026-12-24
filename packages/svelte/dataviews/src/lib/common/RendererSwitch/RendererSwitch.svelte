<script lang="ts">
  import { resolveMessages } from "@canonical/dataviews-core/bindings";
  import { useScripted } from "../../reactivity/index.js";
  import rootContext from "../../scope/rootContext.js";
  import { Button } from "../Button/index.js";
  import type { RendererSwitchProps } from "./types.js";
  import "./styles.css";

  const {
    label,
    renderers,
    messages,
    class: className,
    ...rest
  }: RendererSwitchProps = $props();

  const [getRoot, , hasRoot] = rootContext;
  const root = hasRoot() ? getRoot() : undefined;
  // The words given, else the enclosing root's, else English.
  const words = $derived(
    messages === undefined && root !== undefined
      ? root.messages
      : resolveMessages(messages),
  );
  /** The application's name for the choice, or the words' own. */
  const name = $derived(label ?? words.renderer);
  const scripts = useScripted();

  /** The renderers offered, refused where none is or two share an id. */
  const offered = $derived.by(() => {
    if (renderers.length === 0) {
      throw new Error("RendererSwitch requires at least one renderer");
    }
    if (new Set(renderers.map(({ id }) => id)).size !== renderers.length) {
      throw new Error(
        "RendererSwitch requires a distinct id for each renderer",
      );
    }
    return renderers;
  });
  /** The renderer the reader chose; null until one is. */
  let chosen = $state<string | null>(null);
  // The chosen renderer, or the first: before scripts, until a choice is
  // made, and where the chosen one is no longer offered.
  const active = $derived(
    offered.find(({ id }) => id === chosen) ?? offered.at(0),
  );

  // Forgets a choice the application stopped offering, so that it is not
  // chosen again should the renderer come back. Set off by the renderers
  // offered and by the choice; nothing else reads a choice that left.
  $effect.pre(() => {
    if (chosen !== null && !offered.some(({ id }) => id === chosen)) {
      chosen = null;
    }
  });
</script>

<section {...rest} class={["ds renderer-switch", className]} aria-label={name}>
  {#if active}{#key active.id}<section data-renderer={active.id} aria-label={active.label}>{@render active.content()}</section>{/key}{/if}
  {#if scripts.scripted}<div class="choice" role="group" aria-label={name}>{#each offered as renderer (renderer.id)}<Button type="button" aria-pressed={renderer.id === active?.id} importance={renderer.id === active?.id ? "primary" : "secondary"} onclick={() => { chosen = renderer.id; }}>{renderer.label}</Button>{/each}</div>{/if}
</section>

<!-- @component
Shows one collection through the renderer the reader chooses: a table, cards
or any other the application places. The choice is the switch's alone, held
while it is mounted, and reaches neither the provider, the address nor a
saved view: every renderer reads the same query, rows and selection, and
choosing asks the source for nothing.

It draws the chosen renderer alone, in a region named for it: the first
before scripts run, and until another is chosen. Once scripts run the
renderers are offered after it, one button each, the chosen one pressed, in a
group named by `label` or the words' `renderer`.

No entry of the package exports it: a story or a test imports it from
`src/lib/common/RendererSwitch`.

@throws With no renderer, and with two renderers of one id.

@experimental A prototype that no entry of the package exports: its shape
may change, or it may be withdrawn.
-->
