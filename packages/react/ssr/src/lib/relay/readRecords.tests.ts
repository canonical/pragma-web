import { Environment, Network, RecordSource, Store } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { readRecords } from "./readRecords.js";

describe("readRecords", () => {
  it("returns the store's records as plain JSON", () => {
    const records = {
      "client:root": { __id: "client:root", __typename: "__Root" },
    };
    const environment = new Environment({
      network: Network.create(vi.fn()),
      store: new Store(RecordSource.create(records)),
    });

    expect(JSON.parse(JSON.stringify(readRecords(environment)))).toEqual(
      records,
    );
  });
});
