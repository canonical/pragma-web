<script lang="ts">
  import { isAdmonitionKind } from "@canonical/markdown-core/draw";
  import { Announcement } from "@canonical/svelte-ds-global";
  import type { MarkdownElementProps } from "../../types.js";
  import { ADMONITION_PRESENTATION } from "./constants.js";

  const {
    children,
    "data-admonition": admonition,
    ...rest
  }: MarkdownElementProps<"blockquote"> & {
    readonly "data-admonition"?: unknown;
  } = $props();
</script>

{#if isAdmonitionKind(admonition)}{@const { criticality, label } = ADMONITION_PRESENTATION[admonition]}<Announcement {criticality} heading={label}>{@render children?.()}</Announcement>{:else}<blockquote {...rest}>{@render children?.()}</blockquote>{/if}

<!-- @component
Renders a Markdown blockquote. An admonition (`> [!NOTE]`, `> [!WARNING]`, …)
becomes a design-system announcement whose criticality and heading follow its
kind; any other quote stays a `<blockquote>` carrying its own attributes. The
announcement is a different element, so a quote's attributes (such as `cite`)
do not carry over to it.
-->
