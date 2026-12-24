import type { ComponentProps } from "svelte";
import { render } from "svelte/server";
import MachinesPage from "./MachinesPage.svelte";

/**
 * Render the fixture page as a server sends it.
 *
 * @param props - The page's provider, and what draws its cells.
 * @returns The page's markup, with the marks hydration reads.
 */
export default function renderMachinesPage(
  props: ComponentProps<typeof MachinesPage>,
): string {
  return render(MachinesPage, { props }).body;
}
