import type { ComponentProps } from "svelte";
import { render } from "svelte/server";
import PrototypesPage from "./PrototypesPage.svelte";

/**
 * Render the prototypes' fixture page as a server sends it.
 *
 * @param props - The page's provider.
 * @returns The page's markup, with the marks hydration reads.
 */
export default function renderPrototypesPage(
  props: ComponentProps<typeof PrototypesPage>,
): string {
  return render(PrototypesPage, { props }).body;
}
