<script lang="ts">
  import {
    createDataViewsProvider,
    encodeQuery,
    type Source,
  } from "@canonical/dataviews-core";
  import createLoadedSource from "../../../../src/trial/createLoadedSource.js";
  import { capabilities } from "../../../../src/trial/readMachines.js";
  import {
    type Machine,
    machines,
  } from "../../../../src/types/api/examples/machines.js";
  import createKitNavigation from "../../lib/createKitNavigation.js";
  import Page from "../../lib/Page.svelte";

  let { data } = $props();

  // The first page is load's; every other the source fetches itself.
  // svelte-ignore state_referenced_locally
  const first = createLoadedSource<Machine>({
    capabilities,
    loaded: data.machines,
  });
  let isFirst = true;
  const source: Source<Machine> = {
    capabilities,
    readDelivery: first.readDelivery,
    execute(request, deliver) {
      const held = isFirst ? first.readDelivery?.(request) : null;
      isFirst = false;
      if (held) {
        deliver(held);
        return () => {};
      }
      const controller = new AbortController();
      const params = encodeQuery({
        schema: machines.schema,
        slice: request.slice,
        window: request.window,
      });
      fetch(`/rows?${params}`, { signal: controller.signal })
        .then((response) => response.json())
        .then(
          ({ page }) => deliver({ status: "succeeded", page }),
          () => {},
        );
      return () => controller.abort();
    },
  };
  const provider = createDataViewsProvider({
    collection: machines,
    source,
    navigation: createKitNavigation({ shallow: true }),
  });
  // The first page is drawn from what the source holds, here and on the server.
  provider.refresh();
</script>

<Page {provider} runs={data.runs} />
