import type { ReactElement } from "react";
import type { PreviewHeadingProps } from "./types.js";

/**
 * A heading in the editor's preview, rendered as the `as` tag with its
 * content only: no id, since a page can show several previews at once and
 * their headings must carry no ids that could collide, and no other
 * attribute of the document.
 */
export default function PreviewHeading({
  as: Tag,
  children,
}: PreviewHeadingProps): ReactElement {
  return <Tag>{children}</Tag>;
}
