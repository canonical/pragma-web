<script lang="ts">
  import { mount, unmount } from "svelte";
  import PagedMachines from "./PagedMachines.svelte";
  import type { MachineProviderConfig, StoryWords } from "./types.js";

  const props: StoryWords & {
    /** How the story sets its provider up. */
    options?: MachineProviderConfig | undefined;
    /** The pagination landmark's name. */
    label?: string | undefined;
    /** The page sizes offered. */
    sizes?: readonly number[] | undefined;
  } = $props();

  /**
   * Place the page's first drawing in an element, and nothing after it: the
   * page is drawn apart and thrown away before any of its effects run, so
   * what is kept is what a server sends. What a control holds is written as
   * the attribute a server writes.
   */
  const placeFirstDrawing = (element: HTMLElement) => {
    const apart = document.createElement("div");
    const page = mount(PagedMachines, { target: apart, props });
    for (const option of apart.querySelectorAll("option")) {
      option.toggleAttribute("selected", option.selected);
    }
    element.innerHTML = apart.innerHTML;
    unmount(page);
    return () => element.replaceChildren();
  };
</script>

<div class="no-scripts" {@attach placeFirstDrawing}></div>

<!-- @component
What a server sends for the machines and their pagination, drawn where no
script ever takes over: links and GET forms where the address can say a page,
and plain controls otherwise.
-->
