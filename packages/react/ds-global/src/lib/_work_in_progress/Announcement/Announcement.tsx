import type React from "react";
import type { AnnouncementProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds announcement";

/**
 * The announcement is a persistent, high-visibility UI block used to
 * communicate time-sensitive or critical contextual information directly within
 * a page. It is not triggered by specific system or user events; instead, it is
 * a non-transient call-out used for broad organisational updates, compliance
 * warnings, or upcoming deadlines.
 *
 * @implements ds:global.component.announcement
 */
const Announcement = ({
  severity = "information",
  heading,
  children,
  className,
  ...props
}: AnnouncementProps): React.ReactElement => (
  <div
    className={[componentCssClassName, severity, className]
      .filter(Boolean)
      .join(" ")}
    {...props}
  >
    {/* Icon — signals the type of announcement. Rendered as a masked glyph from
        the severity modifier's `--modifier-icon` channel (see styles.css),
        so the type drives the icon with no per-severity markup. Decorative:
        the type is also conveyed by the heading/content text, not by icon
        alone, so it is aria-hidden. */}
    <span className="icon" aria-hidden="true" />
    {/* The heading and the content render inside spans on purpose: an
        announcement takes phrasing content only (text, links, inline
        emphasis), not headings, paragraphs or custom-styled blocks, so every
        announcement stays plain and consistent. This limitation is intended
        (canonical/pragma-web#1245). */}
    <span className="text">
      {heading != null && <span className="heading">{heading}</span>}
      <span className="content">{children}</span>
    </span>
  </div>
);

export default Announcement;
