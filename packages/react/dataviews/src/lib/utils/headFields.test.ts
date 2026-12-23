import { resolveLabels } from "@canonical/dataviews-core/bindings";
import { machines } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import type { DisplayField } from "../common/index.js";
import headFields from "./headFields.js";

const names = resolveLabels(machines, { fields: { status: "State" } });

describe("headFields", () => {
  it("heads a field without a header by its field's label", () => {
    const fields: readonly DisplayField[] = [
      { id: "status" },
      { id: "count", field: "cores" },
    ];
    const [status, cores] = headFields(fields, names);
    expect(status?.header).toBe("State");
    expect(cores?.header).toBe("cores");
  });

  it("keeps a field's own header, and the list where every field has one", () => {
    const fields: readonly DisplayField[] = [
      { id: "status", header: "Health" },
    ];
    expect(headFields(fields, names)).toBe(fields);
  });
});
