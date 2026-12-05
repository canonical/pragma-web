import type { RouterDehydratedState } from "@canonical/router-core";
import type { ReplayRecords } from "#relay";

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
  /** The GraphQL responses the page was rendered from, for the browser to replay. */
  readonly relay?: { readonly records: ReplayRecords };
}
