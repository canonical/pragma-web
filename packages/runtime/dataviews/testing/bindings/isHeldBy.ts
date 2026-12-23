/** Whether a node is an element or inside it, through any shadow root. */
export default function isHeldBy(node: Node | null, outer: Element): boolean {
  if (node === null) return false;
  if (outer.contains(node)) return true;
  const root = node.getRootNode();
  return root instanceof ShadowRoot && isHeldBy(root.host, outer);
}
