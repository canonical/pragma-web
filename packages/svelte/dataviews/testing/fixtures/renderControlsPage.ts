import type { ComponentProps } from "svelte";
import { render } from "svelte/server";
import ControlsPage from "./ControlsPage.svelte";

/**
 * Render the controls fixture page as a server sends it.
 *
 * @param props - The page's provider, and what its settings menu is given.
 * @returns The page's markup, with the marks hydration reads.
 */
export default function renderControlsPage(
  props: ComponentProps<typeof ControlsPage>,
): string {
  return render(ControlsPage, { props }).body;
}
