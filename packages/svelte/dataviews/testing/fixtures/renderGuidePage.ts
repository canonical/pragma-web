import type { ComponentProps } from "svelte";
import { render } from "svelte/server";
import GuidePage from "./GuidePage.svelte";

/**
 * Render the guide's lists as a server sends them.
 *
 * @param props - The page's provider, and which lists it draws.
 * @returns The page's markup, with the marks hydration reads.
 */
export default function renderGuidePage(
  props: ComponentProps<typeof GuidePage>,
): string {
  return render(GuidePage, { props }).body;
}
