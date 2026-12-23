import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import presentRefused from "./presentRefused.js";

describe("presentRefused", () => {
  it("names what was refused, and why", () => {
    const { scope, listClauses } = createQueryBarParts("status=melted");
    const [refused] = listClauses();
    if (refused?.kind !== "refused") throw new Error("the value is refused");
    const clause = presentRefused(refused, "/x", scope.readWords());
    expect(clause).toMatchObject({
      id: "refused__status",
      kind: "refused",
      label: "status",
      removeHref: "/x",
      entry: null,
    });
    expect(clause.refusal).toContain("melted");
  });
});
