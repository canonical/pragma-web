import { SiteLayout } from "@canonical/prism";
import { useRouter, useRouterState } from "@canonical/router-react";
import { type ReactElement, useEffect, useState } from "react";
import { ModeStrip, type StripSlots } from "#lib/ModeStrip";
import { ShellToolbar, selectVariant, useTier } from "#lib/ShellToolbar";
import { SiteNavigation } from "#lib/SiteNavigation";
import type { SiteFrameProps } from "./types.js";
import "./styles.css";

/**
 * Keeps the page's baseline grid in step with the page as it scrolls: the
 * grid is drawn over the page region from the region's top, so it moves by
 * the page's scroll offset.
 */
function useBaselineScroll(on: boolean): void {
  useEffect(() => {
    const page = document.getElementById("prism-canvas");
    const frame = page?.parentElement;
    if (!on || !page || !frame) return;
    const sync = (): void => {
      frame.style.setProperty(
        "--site-frame-page-scroll",
        `${page.scrollTop}px`,
      );
    };
    sync();
    page.addEventListener("scroll", sync, { passive: true });
    return () => {
      page.removeEventListener("scroll", sync);
      frame.style.removeProperty("--site-frame-page-scroll");
    };
  }, [on]);
}

/**
 * The site's frame: Prism's layout with the site's navigation column, and
 * the mode strip above the page: the display toolbar on its west side, and
 * the current route's `meta.strip` controls and status. The toolbar's Version
 * menu lists the route's `meta.variants` and switches between them by
 * setting search params. It is the component
 * of the router wrapper every page shares, so it stays mounted as the
 * reader moves between pages.
 *
 * The frame carries the product context's root class (Documentation by
 * default), so type, spacing and row heights follow the toolbar's choice,
 * and the baseline grid overlay when it is on.
 */
export default function SiteFrame({ children }: SiteFrameProps): ReactElement {
  const strip = useRouterState(({ match }): StripSlots | undefined =>
    match?.kind === "route" ? match.route.meta?.strip : undefined,
  );
  const { Controls, Status } = strip ?? {};
  const variants = useRouterState(({ match }) =>
    match?.kind === "route" ? match.route.meta?.variants : undefined,
  );
  const search = useRouterState(({ match }) =>
    match?.kind === "route"
      ? (match.search as Readonly<Record<string, unknown>>)
      : undefined,
  );
  const page = useRouterState(({ location }) => location.pathname);
  const router = useRouter();
  const variant = variants ? selectVariant(variants, search) : undefined;
  const [tier, setTier] = useTier();
  const [baseline, setBaseline] = useState(false);
  useBaselineScroll(baseline);

  return (
    <SiteLayout
      className={["site-frame", tier, baseline && "site-frame-baseline"]
        .filter(Boolean)
        .join(" ")}
      header={
        <ModeStrip
          context={
            <ShellToolbar
              baseline={baseline}
              onBaselineChange={setBaseline}
              onTierChange={setTier}
              page={page}
              onVariantChange={(id) => {
                const next = variants?.find((entry) => entry.id === id);
                if (next) router.setSearchParams(next.search);
              }}
              tier={tier}
              variant={variant?.id}
              variants={variants}
            />
          }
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
