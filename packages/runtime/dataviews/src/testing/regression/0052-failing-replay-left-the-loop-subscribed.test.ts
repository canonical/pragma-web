/**
 * Regression: an observation whose replayed command fails to write leaves
 * nothing subscribed.
 *
 * Before the fix, a command issued while an observation's first pass ran was
 * written after the loop had subscribed to the location and the host. A
 * location refusing that write threw out of `observe()` before it returned
 * its release, and both subscriptions stayed behind with no way to remove
 * them.
 */

import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  declare,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import {
  createMemoryNavigation,
  type NavigationAdapter,
} from "../../lib/navigation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
  ],
});

describe("regression 0052 — a failing replay left the loop subscribed", () => {
  it("releases the location and the host when the replayed write throws", () => {
    const memory = createMemoryNavigation({ params: "status=running" });
    let subscribed = 0;
    let written = 0;
    const navigation: NavigationAdapter = {
      ...memory,
      navigate(next, options) {
        if (next.get("status") === "running") {
          throw new Error("navigation refused");
        }
        written += 1;
        memory.navigate(next, options);
      },
      subscribe(listener) {
        subscribed += 1;
        const stop = memory.subscribe(listener);
        return () => {
          subscribed -= 1;
          stop();
        };
      },
    };
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
        answer: answerWith([]),
      }).source,
      navigation,
    });
    // Moved while nothing observed, so the first pass adopts.
    navigation.navigate(new URLSearchParams("status=failed"), {
      history: "replace",
      keepsQuery: false,
    });
    const host = readProviderHost(provider);
    let commanded = false;
    readProviderHost(provider).state.subscribe(() => {
      if (!commanded) {
        commanded = true;
        host.setPredicate({
          field: "status",
          operator: "isAny",
          operands: ["running"],
        });
      }
    });
    expect(() => provider.observe()).toThrow("navigation refused");
    expect(subscribed).toBe(0);
    // Nor does the loop still hear the host: a later reset, whose spelling the
    // location does not carry, writes nothing.
    const before = written;
    provider.store.reset();
    expect(written).toBe(before);
  });
});
