import { describe, expect, it } from "vitest";
import createMachineContext from "./createMachineContext.js";

describe("createMachineContext", () => {
  it("opens a provider at a query, and keeps what is said", () => {
    const { context, said, listFilter } = createMachineContext("cores__gte=1");
    expect(listFilter()).toEqual(["cores gte 1"]);
    expect(context.provider.store.result.state.get().outcome.status).toBe(
      "ready",
    );
    context.announcer.announce("one");
    expect(said).toEqual(["one"]);
  });
});
