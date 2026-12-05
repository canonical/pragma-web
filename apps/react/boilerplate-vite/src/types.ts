import type { StoreRecords } from "@canonical/react-ssr/relay";
import type { RouterDehydratedState } from "@canonical/router-core";

/**
 * What the server embeds in the page for the browser, and what the browser
 * builds itself when no server rendered the page (the client-only scripts).
 */
export interface InitialData extends Record<string, unknown> {
  /** The locale negotiated from the `locale` cookie and `Accept-Language`. */
  readonly locale?: string;
  /** The colour theme read from the `theme` cookie, if one is stored. */
  readonly theme?: "light" | "dark";
  /** The GraphQL endpoint; without one, operations run on the mock schema. */
  readonly graphqlUrl?: string;
  /** The router's state for the rendered URL, which the client resumes. */
  readonly router?: RouterDehydratedState;
  /** The Relay store the page was rendered from. */
  readonly relay?: { readonly records: StoreRecords };
}
