import type { ComponentProps } from "svelte";
import { render } from "svelte/server";
import QueryPage from "./QueryPage.svelte";

/**
 * Render the query fixture page as a server sends it.
 *
 * @param props - The page's provider.
 * @returns The page's markup, with the marks hydration reads.
 */
export default function renderQueryPage(
  props: ComponentProps<typeof QueryPage>,
): string {
  return render(QueryPage, { props }).body;
}
