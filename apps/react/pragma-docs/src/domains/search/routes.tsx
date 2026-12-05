import { SearchPage } from "@canonical/prism";
import { Head } from "@canonical/react-head";
import { route } from "@canonical/router-core";
import { LENSES } from "#lib/SiteNavigation";

/**
 * The search page, at its own address: what the command palette does, for a
 * reader without scripts. It reads its query from `?q=`.
 */
const routes = {
  search: route({
    url: "/search",
    content: () => (
      <>
        <Head title="Search" />
        <SearchPage items={LENSES} />
      </>
    ),
  }),
} as const;

export default routes;
