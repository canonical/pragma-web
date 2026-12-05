import { negotiateLocale } from "@canonical/i18n-core";
import { INITIAL_DATA_KEY } from "@canonical/react-ssr/renderer/constants";
import { i18nConfig } from "#i18n";
import { readGraphqlUrl } from "#relay";
import type { InitialData } from "../types.js";

/**
 * Read what the server embedded in the page.
 *
 * Without a server render (the client-only `dev` and `preview` scripts) the
 * page itself is the only source: the locale is negotiated from the cookie
 * and the browser's languages, and the endpoint is the one set at build time.
 *
 * @param page - The browser window.
 * @returns The initial data the browser entry starts from.
 */
export default function readInitialData(page: Window): InitialData {
  const embedded = (page as unknown as Record<string, InitialData | undefined>)[
    INITIAL_DATA_KEY
  ];

  if (embedded) return embedded;

  return {
    locale: negotiateLocale(i18nConfig, {
      cookieHeader: page.document.cookie,
      acceptLanguage:
        page.navigator.languages?.join(",") ?? page.navigator.language,
    }),
    graphqlUrl: readGraphqlUrl(),
  };
}
