import type { NavigationAdapter } from "@canonical/dataviews-core";
import { html, type TemplateResult } from "lit";
import observe from "../lib/directives/observe.js";

/**
 * The query a location carries, shown the way an address bar would, and
 * following each write. Story-only.
 *
 * @param navigation - Where the applied query lives.
 * @returns The address, in an output named "Location".
 */
export default function renderLocation(
  navigation: NavigationAdapter,
): TemplateResult {
  return html`<p
    ><output aria-label="Location"
      >${observe(
        {
          get: () => `/machines?${navigation.read()}`,
          subscribe: navigation.subscribe,
        },
        (location) => location,
      )}</output
    ></p
  >`;
}
