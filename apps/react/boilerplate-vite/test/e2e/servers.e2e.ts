// @vitest-environment node

/**
 * End-to-end test of the build: boot each of the six server scripts and assert
 * it serves correctly over HTTP. The defects this guards against live at the
 * HTTP/content-type layer (assets served as text/html; a 500 page), so
 * fetch-level assertions catch them — no browser needed.
 *
 * Each cell runs its real package.json script — including the build that
 * `preview:*` performs — so the test mirrors the actual user experience. The
 * `dev*` cells boot in a second or two (tight readiness budget); the
 * `preview*` cells build the client + compile the renderer first, so they get a
 * larger budget. Kept out of the default `test` run via the `*.e2e.ts` name;
 * invoke with `bun run test:e2e`.
 */
import { describe, expect, it } from "vitest";
import { startServer } from "./serverHarness.js";

const CWD = process.cwd();

// Readiness budgets: dev* boots straight away; preview* builds the client +
// renderer before serving, so it needs a larger budget.
// A cold dev start pre-bundles dependencies, which takes longer on a busy machine.
const DEV_READY_MS = 40_000;
const PREVIEW_READY_MS = 90_000;
const TEST_TIMEOUT_MS = PREVIEW_READY_MS + 30_000;

interface Cell {
  /** package.json script to run. */
  script: string;
  /** Readiness budget for this cell's boot (and build, for preview*). */
  timeoutMs: number;
  /**
   * Whether this cell server-renders. The plain `dev`/`preview` cells are the
   * Vite SPA path (no SSR), so they have no `/sitemap.xml` route; the four
   * `*:bun` and `*:express` cells render it from the sitemap step.
   */
  ssr: boolean;
}

const MATRIX: Cell[] = [
  { script: "dev", timeoutMs: DEV_READY_MS, ssr: false },
  { script: "dev:bun", timeoutMs: DEV_READY_MS, ssr: true },
  { script: "dev:express", timeoutMs: DEV_READY_MS, ssr: true },
  { script: "preview", timeoutMs: PREVIEW_READY_MS, ssr: false },
  { script: "preview:bun", timeoutMs: PREVIEW_READY_MS, ssr: true },
  { script: "preview:express", timeoutMs: PREVIEW_READY_MS, ssr: true },
];

/** A JS/TS module or CSS-as-JS asset must never come back as the HTML page. */
const JS_CONTENT_TYPE = /javascript/;

describe("server matrix serves correctly", () => {
  for (const cell of MATRIX) {
    it(
      `${cell.script} serves an HTML page and JS assets (not HTML)`,
      async () => {
        const server = await startServer(cell.script, CWD, {
          timeoutMs: cell.timeoutMs,
        });
        try {
          // 1. The document renders.
          const page = await fetch(`${server.base}/`);
          expect(page.status).toBe(200);
          expect(page.headers.get("content-type")).toMatch(/text\/html/);
          const html = await page.text();
          expect(html).toContain('id="root"');

          // 2. The HTML references at least one client script.
          const scriptSrc = html.match(/<script[^>]+src="([^"]+)"/)?.[1];
          expect(
            scriptSrc,
            "page should reference a client script",
          ).toBeTruthy();

          // 3. That script is served as JavaScript — never the HTML page.
          //    (This is the exact defect: assets returned with a text/html MIME.)
          const asset = await fetch(new URL(scriptSrc as string, server.base));
          expect(asset.status).toBe(200);
          expect(asset.headers.get("content-type")).toMatch(JS_CONTENT_TYPE);

          // 4. SSR cells carry the page's own title, inside <head>, in the
          //    served HTML — the point of @canonical/react-head's <Head>, and
          //    the thing that was silently missing before it: head tags were
          //    applied in an effect, which never runs on the server. Scoped to
          //    <head> deliberately: a title streamed in after a suspended
          //    boundary lands in <body>, which is a regression a whole-document
          //    match would not see. Exactly one, because the shell carries none
          //    for the page's to beat.
          if (cell.ssr) {
            const head = html.slice(0, html.indexOf("</head>"));

            expect(head.match(/<title>/g)?.length ?? 0).toBe(1);
            expect(head).toContain("<title>Home — Boilerplate</title>");
          }

          // 5. SSR cells render /sitemap.xml as XML from the sitemap renderer —
          //    the second renderer, picked by path, never the HTML app. (The SPA
          //    dev/preview cells have no SSR route, so they are exempt.)
          if (cell.ssr) {
            const sitemap = await fetch(`${server.base}/sitemap.xml`);
            expect(sitemap.status).toBe(200);
            expect(sitemap.headers.get("content-type")).toMatch(/xml/);
            const xml = await sitemap.text();
            expect(xml).toContain("<urlset");
            expect(xml).toContain("<loc>");
          }

          // 6. SSR cells negotiate the locale per request (i18n-core:
          //    cookie > Accept-Language > default) and render the translated
          //    document server-side: `<html lang dir>` plus the localized
          //    navigation chrome, before any client JavaScript runs.
          if (cell.ssr) {
            const french = await fetch(`${server.base}/`, {
              headers: { cookie: "locale=fr" },
            });
            const frenchHtml = await french.text();
            expect(frenchHtml).toContain('lang="fr"');
            expect(frenchHtml).toContain('dir="ltr"');
            expect(frenchHtml).toContain("Accueil");

            const arabic = await fetch(`${server.base}/`, {
              headers: { "accept-language": "ar-EG,ar;q=0.9,en;q=0.5" },
            });
            const arabicHtml = await arabic.text();
            expect(arabicHtml).toContain('lang="ar"');
            expect(arabicHtml).toContain('dir="rtl"');
            expect(arabicHtml).toContain("الرئيسية");
          }

          // SSR cells answer with the router's disposition: a matched
          // not-found page is a real 404, static redirect routes and the
          // auth guard are real HTTP redirects, and an authorized request
          // renders 200. (The SPA cells stay 200-only: Vite's static
          // fallback serves index.html for every route and cannot express
          // router statuses.)
          if (cell.ssr) {
            // The theme and language forms without JavaScript: each posts,
            // gets the cookie and a 303 back, and the next render carries it.
            const themeForm = await fetch(`${server.base}/preferences`, {
              method: "POST",
              redirect: "manual",
              headers: {
                "content-type": "application/x-www-form-urlencoded",
                referer: `${server.base}/catalog`,
              },
              body: "theme=dark",
            });
            expect(themeForm.status).toBe(303);
            expect(themeForm.headers.get("location")).toBe("/catalog");
            const themeCookie = themeForm.headers.get("set-cookie") ?? "";
            expect(themeCookie).toMatch(
              /^theme=dark; Path=\/; Max-Age=31536000; SameSite=Lax/,
            );
            expect(themeCookie).not.toMatch(/HttpOnly/i);
            const themed = await (
              await fetch(`${server.base}/catalog`, {
                headers: { cookie: themeCookie.split(";")[0] },
              })
            ).text();
            expect(themed).toContain('class="app comfortable dark"');
            expect(themed).toMatch(/<option value="dark" selected="">/);

            const languageForm = await fetch(`${server.base}/language`, {
              method: "POST",
              redirect: "manual",
              headers: { "content-type": "application/x-www-form-urlencoded" },
              body: "locale=ar",
            });
            expect(languageForm.status).toBe(303);
            expect(languageForm.headers.get("location")).toBe("/");
            const localeCookie = languageForm.headers.get("set-cookie") ?? "";
            expect(localeCookie).toMatch(
              /^locale=ar; Path=\/; Max-Age=31536000; SameSite=Lax/,
            );
            const localized = await (
              await fetch(`${server.base}/`, {
                headers: { cookie: localeCookie.split(";")[0] },
              })
            ).text();
            expect(localized).toContain('lang="ar"');
            expect(localized).toContain('dir="rtl"');
            expect(localized).toMatch(/<noscript><button[^>]*type="submit"/);
          }

          if (cell.ssr) {
            const notFound = await fetch(
              `${server.base}/definitely-not-a-page`,
            );
            expect(notFound.status).toBe(404);
            const notFoundHtml = await notFound.text();
            expect(notFoundHtml).toContain('id="root"');

            const legacy = await fetch(`${server.base}/home`, {
              redirect: "manual",
            });
            expect(legacy.status).toBe(301);
            const legacyLocation = legacy.headers.get("location");
            expect(legacyLocation, "301 must carry a Location").toBeTruthy();
            expect(
              new URL(legacyLocation as string, server.base).pathname,
            ).toBe("/");

            const guarded = await fetch(`${server.base}/account`, {
              redirect: "manual",
            });
            expect(guarded.status).toBe(302);
            const guardedHeader = guarded.headers.get("location");
            expect(guardedHeader, "302 must carry a Location").toBeTruthy();
            const guardedLocation = new URL(
              guardedHeader as string,
              server.base,
            );
            expect(guardedLocation.pathname).toBe("/login");
            expect(guardedLocation.searchParams.get("from")).toBe("/account");

            // The auth decision comes from the router's own match, so URL
            // shapes the router normalizes differently from a raw-URL check
            // must still redirect: a trailing slash, and duplicate auth
            // values where the router keeps the last one.
            const trailing = await fetch(`${server.base}/account/`, {
              redirect: "manual",
            });
            expect(trailing.status).toBe(302);

            const duplicated = await fetch(
              `${server.base}/account?auth=1&auth=0`,
              { redirect: "manual" },
            );
            expect(duplicated.status).toBe(302);

            const authorized = await fetch(`${server.base}/account?auth=1`);
            expect(authorized.status).toBe(200);

            // A path starting with // is a path on this site, never another
            // host: the same 404 on every stack, and a preference form
            // posted there from elsewhere sends the reader home.
            const doubled = await fetch(`${server.base}//evil.com/catalog`);
            expect(doubled.status).toBe(404);
            const phished = await fetch(
              `${server.base}//evil.com/preferences`,
              {
                method: "POST",
                redirect: "manual",
                headers: {
                  "content-type": "application/x-www-form-urlencoded",
                  referer: "http://evil.com/phish",
                },
                body: "theme=dark",
              },
            );
            expect(phished.status).toBe(404);
            expect(phished.headers.get("location")).toBeNull();
            const offsite = await fetch(`${server.base}/preferences`, {
              method: "POST",
              redirect: "manual",
              headers: {
                "content-type": "application/x-www-form-urlencoded",
                referer: "http://evil.com/phish",
              },
              body: "theme=dark",
            });
            expect(offsite.headers.get("location")).toBe("/");

            // A path with malformed percent-encoding is a client error,
            // answered without a stack trace.
            const malformed = await fetch(`${server.base}/guides/%E0%A4%A`);
            expect(malformed.status).toBe(400);
            expect((await fetch(`${server.base}/%E0%A4%A`)).status).toBe(400);
            expect(await malformed.text()).not.toMatch(
              /node_modules|at \w+ \(/,
            );
          }

          // SSR cells fetch a route's data by running its warm before
          // rendering: the catalog page arrives with server-rendered product
          // markup (a name only real data produces) and embeds the Relay
          // records and router state the client hydrates from — while a page
          // whose route fetches nothing embeds no catalog records.
          if (cell.ssr) {
            const catalog = await fetch(`${server.base}/catalog`);
            expect(catalog.status).toBe(200);
            const catalogHtml = await catalog.text();
            const catalogData = catalogHtml.slice(
              catalogHtml.indexOf("__INITIAL_DATA__"),
            );
            expect(catalogHtml).toContain("Vanguard Workstation");
            expect(catalogData).toContain('"relay":{"records":[{');
            expect(catalogData).toContain('"Product:1"');
            expect(catalogData).toContain(
              '"router":{"href":"/catalog","kind":"route","routeId":"catalog"',
            );

            const home = await fetch(`${server.base}/`);
            const homeHtml = await home.text();
            expect(
              homeHtml.slice(homeHtml.indexOf("__INITIAL_DATA__")),
            ).not.toContain('"Product:1"');
          }

          // SSR cells render the dashboard under the top bar, inside the
          // application shell, each a surface: its own title in <head>, the
          // side navigation with the current page marked, and the design
          // system's icons served at /icons, which its items reference.
          if (cell.ssr) {
            const dashboard = await fetch(`${server.base}/dashboard`);
            expect(dashboard.status).toBe(200);
            const dashboardHtml = await dashboard.text();
            const dashboardHead = dashboardHtml.slice(
              0,
              dashboardHtml.indexOf("</head>"),
            );

            expect(dashboardHead.match(/<title>/g)?.length ?? 0).toBe(1);
            expect(dashboardHead).toContain(
              "<title>Dashboard — Boilerplate</title>",
            );
            expect(dashboardHtml).toContain('class="ds top-bar surface"');
            expect(dashboardHtml).toContain(
              'class="ds application-shell surface"',
            );
            expect(dashboardHtml).toContain('class="ds side-navigation"');
            expect(dashboardHtml).toContain(
              'aria-current="page" class="row" href="/dashboard"',
            );

            const icon = await fetch(`${server.base}/icons/containers.svg`);
            expect(icon.status).toBe(200);
            expect(icon.headers.get("content-type")).toMatch(/svg/);
          }
        } finally {
          await server.stop();
        }
      },
      TEST_TIMEOUT_MS,
    );
  }
});
