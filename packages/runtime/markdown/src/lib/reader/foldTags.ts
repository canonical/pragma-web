import { createElement } from "./createNodes.js";
import type { BuildContext, BuildNode, TagMarker, TooDeep } from "./types.js";

/**
 * Fold the tag markers of a list of nodes into elements holding what they
 * enclose, and report a closing tag with no opening, a closing tag for
 * another tag, and a tag left open at the end of `where`. A self-closing
 * tag holds nothing. Tags nesting deeper than the limit throw `TooDeep`.
 */
export default function foldTags(
  nodes: readonly BuildNode[],
  where: string,
  { errors, maxDepth, tagPoints }: BuildContext,
): BuildNode[] {
  const root: BuildNode[] = [];
  const open: { marker: TagMarker; children: BuildNode[] }[] = [];
  const report = (message: string, marker: TagMarker, other = marker) => {
    if (!(marker.refused || other.refused)) {
      errors.push({ ...marker.at, message });
    }
  };
  for (const node of nodes) {
    const children = open.at(-1)?.children ?? root;
    if (node.type !== "tag") {
      children.push(node);
    } else if (node.closing) {
      const opened = open.pop();
      if (opened === undefined) {
        errors.push({
          ...node.at,
          message: `Unexpected closing tag \`</${node.name}>\``,
        });
      } else if (opened.marker.name !== node.name) {
        report(
          `Expected a closing tag for \`<${opened.marker.name}>\` before \`</${node.name}>\``,
          opened.marker,
          node,
        );
      }
    } else {
      const element = createElement(node.name, { ...node.properties });
      tagPoints.set(element, node.at);
      children.push(element);
      if (!node.selfClosing) {
        if (open.length >= maxDepth) {
          const tooDeep: TooDeep = { tooDeep: true, at: node.at };
          throw tooDeep;
        }
        open.push({ marker: node, children: element.children });
      }
    }
  }
  for (const { marker } of open) {
    report(
      `Expected a closing tag for \`<${marker.name}>\` before the end of ${where}`,
      marker,
    );
  }
  return root;
}
