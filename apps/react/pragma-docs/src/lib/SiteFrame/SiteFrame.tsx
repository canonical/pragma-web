import { SiteLayout } from "@canonical/prism";
import { useRouterState } from "@canonical/router-react";
import type { ReactElement } from "react";
import { ModeStrip, type StripSlots } from "#lib/ModeStrip";
import { SiteNavigation } from "#lib/SiteNavigation";
import type { SiteFrameProps } from "./types.js";
import "./styles.css";

/**
 * The site's frame: Prism's layout with the site's navigation column, and
 * the mode strip above the page, filled from the current route's
 * `meta.strip`. It is the component of the router wrapper every page shares,
 * so it stays mounted as the reader moves between pages.
 */
export default function SiteFrame({ children }: SiteFrameProps): ReactElement {
  const strip = useRouterState(({ match }): StripSlots | undefined =>
    match?.kind === "route" ? match.route.meta?.strip : undefined,
  );
  const { Context, Controls, Status } = strip ?? {};

  return (
    <SiteLayout
      className="site-frame"
      header={
        <ModeStrip
          context={Context ? <Context /> : undefined}
          controls={Controls ? <Controls /> : undefined}
          status={Status ? <Status /> : undefined}
        />
      }
      navigation={<SiteNavigation />}
    >
      {children}
    </SiteLayout>
  );
}
