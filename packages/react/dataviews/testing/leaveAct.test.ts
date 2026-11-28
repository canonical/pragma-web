import { describe, expect, it } from "vitest";
import leaveAct from "./leaveAct.js";

const scope = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean | undefined };

describe("leaveAct", () => {
  const before = scope.IS_REACT_ACT_ENVIRONMENT;

  it("leaves act for the test that calls it", () => {
    leaveAct();
    expect(scope.IS_REACT_ACT_ENVIRONMENT).toBe(false);
  });

  it("puts act back once that test ends", () => {
    expect(scope.IS_REACT_ACT_ENVIRONMENT).toBe(before);
  });
});
