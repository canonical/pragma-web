import { describe, expect, it } from "vitest";
import showConsumerCode from "./showConsumerCode.js";

const spell = (source?: string): string =>
  showConsumerCode({
    parts: ["DataViews"],
    columns: "export const columns = createColumns({});",
    source,
    markup: "<DataViews {provider} />",
  }).consumerCode;

describe("showConsumerCode", () => {
  it("gives a source that runs actions the runner", () => {
    const code = spell(
      "createArraySource({\n  rows: machines,\n  runAction: run,\n})",
    );
    expect(code).toContain("    createActionRunner,\n");
    expect(code).toContain("\n    actions: createActionRunner,\n");
  });

  it("gives no runner to a source that runs none", () => {
    expect(spell()).not.toContain("createActionRunner");
  });
});
