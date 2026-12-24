import { html, type TemplateResult } from "lit";
import StoryBlocks, { type BlockContext } from "./StoryBlocks.js";

// Here, where the host is drawn: the package marks only its elements'
// entries as modules with effects, so a module that only registered the
// host would be left out of a build.
customElements.define("story-blocks", StoryBlocks);

/**
 * Draw one of the query bar's blocks in a story's own host. Story-only.
 *
 * @param draw - Draws the block, from what the host keeps for it.
 * @returns The host.
 */
export default function renderBlock(
  draw: (context: BlockContext) => unknown,
): TemplateResult {
  return html`<story-blocks .draw=${draw}></story-blocks>`;
}
