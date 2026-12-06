/** A node as its text is read: text, or something that may hold nodes. */
type TextNode = {
  readonly type: string;
  readonly value?: unknown;
  readonly children?: readonly TextNode[];
};

/**
 * The text an element holds: the values of the text nodes inside it, in
 * order, with nothing else. Walks without recursion.
 */
export default function getText(node: {
  readonly children: readonly TextNode[];
}): string {
  let text = "";
  const pending: TextNode[] = [...node.children].reverse();
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    if (next.type === "text") {
      text += String(next.value);
    }
    const children = next.children ?? [];
    for (let index = children.length - 1; index >= 0; index -= 1) {
      pending.push(children[index] as TextNode);
    }
  }
  return text;
}
