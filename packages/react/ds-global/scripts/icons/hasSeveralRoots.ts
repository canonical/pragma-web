import type { JsxTag } from "./types.js";

/** Whether a run of tags has more than one root element. */
export default function hasSeveralRoots(tags: readonly JsxTag[]): boolean {
  let level = 0;
  let roots = 0;
  for (const tag of tags) {
    if (tag.kind === "close") {
      level -= 1;
      continue;
    }
    if (level === 0) roots += 1;
    if (tag.kind === "open") level += 1;
  }
  return roots > 1;
}
