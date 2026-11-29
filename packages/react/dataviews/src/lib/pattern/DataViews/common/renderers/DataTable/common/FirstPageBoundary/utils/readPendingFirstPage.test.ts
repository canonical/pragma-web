import { readProviderHost } from "@canonical/dataviews-core/bindings";
import { describe, expect, it } from "vitest";
import {
  buildMachine,
  createMachineProvider,
  deliverRows,
} from "../../../../../../../../../../testing/index.js";
import readPendingFirstPage from "./readPendingFirstPage.js";

const rows = [buildMachine("m-1", "alpha")];

describe("readPendingFirstPage", () => {
  it("is null before the page is asked for", () => {
    const { provider } = createMachineProvider();
    expect(readPendingFirstPage(provider)).toBeNull();
  });

  it("is null once a page is drawn, even while another is asked for", () => {
    const { provider } = createMachineProvider({ rows });
    provider.refresh();
    const host = readProviderHost(provider);
    host.refresh();
    expect(provider.state.get().pendingRequestId).not.toBeNull();
    expect(readPendingFirstPage(provider)).toBeNull();
  });

  it("holds one promise per request, settled when the page stops pending", async () => {
    const { provider } = createMachineProvider();
    const host = readProviderHost(provider);
    const first = host.refresh();
    const waited = readPendingFirstPage(provider);
    expect(readPendingFirstPage(provider)).toBe(waited);
    // Asked again before an answer: still pending, under a new request.
    const second = host.refresh();
    expect(second).not.toBe(first);
    const answer = readPendingFirstPage(provider);
    expect(answer).not.toBe(waited);
    host.complete(second, deliverRows(rows));
    await expect(Promise.all([waited, answer])).resolves.toEqual([
      undefined,
      undefined,
    ]);
    expect(readPendingFirstPage(provider)).toBeNull();
  });

  it("listens to the state until the page settles, and to nothing after", async () => {
    const { provider } = createMachineProvider();
    const host = readProviderHost(provider);
    const subscribe = provider.state.subscribe;
    let listening = 0;
    const counted = {
      ...provider,
      state: {
        ...provider.state,
        subscribe: (listener: () => void) => {
          listening += 1;
          const stop = subscribe(listener);
          return () => {
            listening -= 1;
            stop();
          };
        },
      },
    };
    const request = host.refresh();
    const answer = readPendingFirstPage(counted);
    expect(listening).toBe(1);
    host.complete(request, deliverRows(rows));
    await answer;
    expect(listening).toBe(0);
  });
});
