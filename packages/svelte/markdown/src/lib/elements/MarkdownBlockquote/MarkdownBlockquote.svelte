<script lang="ts">
  import { isAdmonitionKind } from "@canonical/markdown-core/draw";
  import { Announcement } from "@canonical/svelte-ds-global";
  import type { MarkdownElementProps } from "../../types.js";
  import { ADMONITION_PRESENTATION } from "./constants.js";

  const { children, "data-admonition": admonition }: MarkdownElementProps =
    $props();
</script>

{#if isAdmonitionKind(admonition)}{@const { severity, label } = ADMONITION_PRESENTATION[admonition]}<Announcement {severity} heading={label}>{@render children?.()}</Announcement>{:else}<blockquote>{@render children?.()}</blockquote>{/if}

<!-- @component
Renders a Markdown blockquote. An admonition (`> [!NOTE]`, `> [!WARNING]`, …)
becomes a design-system announcement whose severity and heading follow its
kind; any other quote stays a `<blockquote>`. It takes its content and
admonition kind by name and passes nothing else on: the reader gives a quote
no other attribute.
-->
