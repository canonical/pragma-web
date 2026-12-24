<script lang="ts">
  import { isPlainClick } from "@canonical/dataviews-core/bindings";
  import { Icon } from "../../../../common/Icon/index.js";
  import { IconButton } from "../../../../common/IconButton/index.js";
  import "@canonical/styles-dataviews/subcomponent/PaginationBar/common/PageControl/styles.css";

  const {
    label,
    icon,
    class: className,
    destination,
    reachable,
    onnavigate,
  }: {
    /** The way's name, which names its control. */
    label: string;
    /** The name of the control's icon. */
    icon: string;
    /** Which way it is, as the stylesheet knows it. */
    class: string;
    /** Where the way leads as a link; null where addresses cannot say it. */
    destination: string | null;
    /** Whether there is a page that way. */
    reachable: boolean;
    onnavigate: () => void;
  } = $props();
</script>

{#if reachable && destination !== null}<a class={["ds page-control", className]} href={destination} onclick={(event) => { if (isPlainClick(event)) { event.preventDefault(); onnavigate(); } }}><span class="icon"><Icon {icon} aria-label={label} /></span></a>{:else}<IconButton type="button" importance="tertiary" {icon} class={[destination === null && "scripted", className]} aria-label={label} disabled={!reachable} onclick={onnavigate} />{/if}

<!-- @component
One way to another page: a link where the page is reachable and the address
can say it, an icon button otherwise. A plain click on the link moves the
page in place; any other is the browser's.
-->
