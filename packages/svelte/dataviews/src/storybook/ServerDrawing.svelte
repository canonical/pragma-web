<script lang="ts" generics="TProps extends Record<string, unknown>">
  import { type Component, mount, unmount } from "svelte";

  const {
    page,
    props,
  }: {
    /** The page a server would draw. */
    page: Component<TProps>;
    /** What the page is drawn with. */
    props: TProps;
  } = $props();

  /**
   * Place the page's first drawing in an element, and nothing after it: the
   * page is drawn apart and thrown away before any of its effects run, so
   * what is kept is what a server sends. What a control holds is written as
   * the attribute a server writes.
   */
  const placeFirstDrawing = (element: HTMLElement) => {
    const apart = document.createElement("div");
    const drawn = mount(page, { target: apart, props });
    for (const option of apart.querySelectorAll("option")) {
      option.toggleAttribute("selected", option.selected);
    }
    for (const input of apart.querySelectorAll("input")) {
      if (input.type === "checkbox" || input.type === "radio") {
        input.toggleAttribute("checked", input.checked);
      } else if (input.value !== "") {
        input.setAttribute("value", input.value);
      }
    }
    element.innerHTML = apart.innerHTML;
    unmount(drawn);
    return () => element.replaceChildren();
  };
</script>

<div class="no-scripts" {@attach placeFirstDrawing}></div>

<!-- @component
What a server sends for a page, drawn where no script ever takes over: links
and GET forms where the address can say them, and plain controls otherwise.
It is shown as a page with scripting disabled shows it.
-->
