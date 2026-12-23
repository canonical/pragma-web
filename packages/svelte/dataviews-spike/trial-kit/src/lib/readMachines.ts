import {
  createArraySource,
  decodeQuery,
  type LoadedAnswer,
  type SourcePage,
} from "@canonical/dataviews-core";
import {
  type Machine,
  machines,
  rows,
} from "../../../src/types/api/examples/machines.js";

const table = createArraySource({ collection: machines, rows });
export const { capabilities } = table;

/** What a load function or an endpoint does: one page for an address. */
export default function readMachines(
  params: string,
): Extract<LoadedAnswer<Machine>, { page: unknown }> {
  const { slice, window } = decodeQuery({
    schema: machines.schema,
    params: new URLSearchParams(params),
    capabilities,
  });
  const delivery = table.readDelivery({
    slice,
    window,
    requestId: "load",
    facets: [],
    refresh: false,
  });
  if (delivery?.status !== "succeeded") throw new Error("unreadable");
  return {
    query: { slice, window },
    page: delivery.page as SourcePage<Machine>,
  };
}
