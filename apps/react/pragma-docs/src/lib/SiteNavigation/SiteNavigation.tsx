import { CommandPalette, Navigation } from "@canonical/prism";
import { Link } from "@canonical/router-react";
import type { ReactElement } from "react";
import { PlaygroundIcon, SignInIcon } from "#lib/LensIcons";
import ThemeSelector from "#lib/ThemeSelector";
import { LENSES } from "./constants.js";
import type { SiteNavigationProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "site-navigation";

/**
 * The navigation column: the site's name, the command palette, the lenses,
 * and the utilities that are not lenses (the playground, the demo sign-in
 * and the theme).
 */
export default function SiteNavigation({
  className,
  ...props
}: SiteNavigationProps): ReactElement {
  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      <Link className={`${componentCssClassName}-brand`} to="home">
        Pragma
        <small>design system docs</small>
      </Link>
      <CommandPalette items={LENSES} search="search" />
      <Navigation items={LENSES} />
      <nav
        aria-label="Utilities"
        className={`${componentCssClassName}-utilities`}
      >
        <ul>
          <li>
            <Link className={`${componentCssClassName}-link`} to="playground">
              <PlaygroundIcon />
              Playground
            </Link>
          </li>
          <li>
            <Link
              className={`${componentCssClassName}-link`}
              search={{ auth: "1" }}
              to="account"
            >
              <SignInIcon />
              Demo sign-in
            </Link>
          </li>
          <li className={`${componentCssClassName}-theme`}>
            <ThemeSelector />
          </li>
        </ul>
      </nav>
      <p className={`${componentCssClassName}-colophon`}>
        Pragma — the design system, documented from its knowledge graph.
      </p>
    </div>
  );
}
