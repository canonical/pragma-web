import { describe, expect, it } from "vitest";
import type { Source } from "../../src/lib/index.js";
import type { Machine } from "../examples/index.js";
import { createFailingSource, createMachineSource } from "../examples/index.js";
import readFailureReason from "./readFailureReason.js";

describe("readFailureReason", () => {
  it("reads the reason a story source fails with", async () => {
    await expect(readFailureReason(createFailingSource())).resolves.toBe(
      "the machine inventory could not be reached",
    );
  });

  it("waits for a failure delivered later, and stops the request after", async () => {
    let stopped = false;
    const source: Source<Machine> = {
      ...createMachineSource(),
      readDelivery: () => null,
      execute: (_request, deliver) => {
        queueMicrotask(() => {
          deliver({
            status: "failed",
            failure: { reason: "offline", cause: null, transient: true },
          });
        });
        return () => {
          stopped = true;
        };
      },
    };
    await expect(readFailureReason(source)).resolves.toBe("offline");
    expect(stopped).toBe(true);
  });
});
