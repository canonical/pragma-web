<script lang="ts" generics="TProps extends Record<string, unknown>">
  import { type Component, mount, unmount } from "svelte";
  import "./noScripts.css";

  const {
    page,
    props,
    style,
    onfollow,
  }: {
    /** The page a server would draw. */
    page: Component<TProps>;
    /** What the page is drawn with. */
    props: TProps;
    /** The style of what the page stands in, such as its width. */
    style?: string | undefined;
    /**
     * Called with the search of each address the page leads to, by a link or
     * a submitted form, in place of leaving the story.
     */
    onfollow?: ((search: string) => void) | undefined;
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

  /**
   * Hear every link and form of the page inside an element, which keeps no
   * role of its own, so the links and forms keep theirs.
   */
  const followAddresses = (element: HTMLElement) => {
    if (onfollow === undefined) return;
    const follow = onfollow;
    const handleClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>(
        "a[href]",
      );
      if (link === null) return;
      event.preventDefault();
      follow(new URL(link.href).search);
    };
    const handleSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      const params = new URLSearchParams();
      for (const [key, value] of new FormData(
        event.target as HTMLFormElement,
        event.submitter,
      )) {
        params.append(key, String(value));
      }
      follow(`?${params.toString()}`);
    };
    element.addEventListener("click", handleClick);
    element.addEventListener("submit", handleSubmit);
    return () => {
      element.removeEventListener("click", handleClick);
      element.removeEventListener("submit", handleSubmit);
    };
  };
</script>

<div class="no-scripts" {style} {@attach placeFirstDrawing} {@attach followAddresses}></div>

<!-- @component
What a server sends for a page, drawn where no script ever takes over: links
and GET forms where the address can say them, and plain controls otherwise.
It is shown as a page with scripting disabled shows it. With `onfollow`, a
followed link or a submitted form is told in place of leaving the story.
-->
