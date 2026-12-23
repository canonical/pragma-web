/** Shared test constants. */

/** The fields whose facets the chart tests ask for. */
export const CHART_FACETS = ["status", "cores"] as const;

/** Where a test's mock API requests are addressed; the handlers match any origin. */
export const MOCK_API_ORIGIN = "http://localhost";

/** How long the core's announcer joins what is said in one moment, in milliseconds. */
export const COALESCE_DELAY_MS = 100;

/** How long the core's announcer shows an announcement, in milliseconds. */
export const CLEAR_DELAY_MS = 7000;
