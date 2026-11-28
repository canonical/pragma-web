import { createDataViewsProvider } from "@canonical/dataviews-core";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildMachine,
  createWarmingSource,
  machines,
  readStreamUntil,
} from "../../../../../../../../../testing/index.js";
import FirstPageBoundary from "./FirstPageBoundary.js";

describe("FirstPageBoundary on the server", () => {
  it("sends its table as the shell while the page pends, then again with the page", async () => {
    const { source, warm } = createWarmingSource([
      buildMachine("m-1", "alpha"),
    ]);
    const provider = createDataViewsProvider({ collection: machines, source });
    provider.refresh();
    const Status = () => <p>{provider.state.get().result.status}</p>;
    const reader = (
      await renderToReadableStream(
        <main>
          <FirstPageBoundary provider={provider}>
            <Status />
          </FirstPageBoundary>
        </main>,
      )
    ).getReader();
    const shell = await readStreamUntil(reader, "<!--/$-->");
    warm();
    provider.refresh();
    const html = shell + (await readStreamUntil(reader));
    expect(html).toMatch(
      /^<main><!--\$\?--><template id="B:0"><\/template><p>pending<\/p><!--\/\$--><\/main>/,
    );
    expect(html).toMatch(/<div hidden id="S:0"><p>ready<\/p><\/div>/);
  });

  it("sends its table once, in place, when the page is in", async () => {
    const { source, warm } = createWarmingSource([
      buildMachine("m-1", "alpha"),
    ]);
    warm();
    const provider = createDataViewsProvider({ collection: machines, source });
    provider.refresh();
    const stream = await renderToReadableStream(
      <main>
        <FirstPageBoundary provider={provider}>
          <p>{provider.state.get().result.status}</p>
        </FirstPageBoundary>
      </main>,
    );
    await stream.allReady;
    expect(await new Response(stream).text()).toBe(
      "<main><!--$--><p>ready</p><!--/$--></main>",
    );
  });
});
