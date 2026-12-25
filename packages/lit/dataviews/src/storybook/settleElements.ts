/**
 * Wait until every element a story drew has drawn itself, the nested ones
 * too. An element draws after the story has: one that refuses what a control
 * was set to says so only then, and the reason reaches Storybook, which shows
 * it in place of the story, only through a promise it waits for. Story-only.
 *
 * @param root - What holds the story.
 * @throws What an element threw as it drew.
 */
export default async function settleElements(root: ParentNode): Promise<void> {
  for (const element of root.querySelectorAll("*")) {
    if ("updateComplete" in element) {
      await element.updateComplete;
    }
    if (element.shadowRoot !== null) {
      await settleElements(element.shadowRoot);
    }
  }
}
