import type { ReactElement } from "react";
import type { SiteLayoutProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-site-layout";
const canvasId = "prism-canvas";

/**
 * The frame of a Prism site: the navigation in a column of its own, off the
 * grid at a fixed width, and the page on the intrinsic grid beside it. Put it
 * in a router wrapper shared by the site's routes, so it stays mounted while
 * the reader moves between pages; on a small screen the navigation moves
 * above the page.
 *
 * The page region is a `.grid.intrinsic` from `@canonical/styles`, with one
 * correction: below the width of four 100px columns the minimum gives way, so
 * a phone still gets four columns and never scrolls sideways. Each child of
 * the page region takes a whole row; a page lays out its own parts on the
 * grid with spans of 2, 4 or 8 columns.
 */
export default function SiteLayout({
  navigation,
  header,
  children,
  className,
  ...props
}: SiteLayoutProps): ReactElement {
  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      <a className={`${componentCssClassName}-skip`} href={`#${canvasId}`}>
        Skip to content
      </a>
      <div className={`${componentCssClassName}-navigation`}>{navigation}</div>
      {header === undefined ? null : (
        <div className={`${componentCssClassName}-header`}>{header}</div>
      )}
      <main
        className={`${componentCssClassName}-page grid intrinsic`}
        id={canvasId}
        tabIndex={-1}
      >
        {children}
      </main>
    </div>
  );
}
