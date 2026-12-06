import type { PageData } from "@canonical/prism";
import { INITIAL_DATA_KEY } from "@canonical/react-ssr/renderer/constants";
import type { SitePageData } from "../types.js";

/**
 * Read what the server embedded in the page. The client-only `dev` and
 * `preview` scripts render no page on the server, so there may be none.
 *
 * @param page - The browser window.
 */
export default function readPageData(
  page: Window,
): PageData<SitePageData> | undefined {
  const embedded: unknown = Reflect.get(page, INITIAL_DATA_KEY);

  return typeof embedded === "object" && embedded !== null
    ? (embedded as PageData<SitePageData>)
    : undefined;
}
