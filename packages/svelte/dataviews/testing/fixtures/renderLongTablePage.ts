import type { ComponentProps } from "svelte";
import { render } from "svelte/server";
import LongTablePage from "./LongTablePage.svelte";

/**
 * Render the long table fixture page as a server sends it.
 *
 * @param props - The page's provider.
 * @returns The page's markup, with the marks hydration reads.
 */
export default function renderLongTablePage(
  props: ComponentProps<typeof LongTablePage>,
): string {
  return render(LongTablePage, { props }).body;
}
