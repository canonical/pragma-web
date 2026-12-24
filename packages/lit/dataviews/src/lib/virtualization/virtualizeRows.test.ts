import { describe, expect, it } from "vitest";
import virtualizeRows from "./virtualizeRows.js";

describe("virtualizeRows", () => {
  it.each([0, -24, Number.NaN, Number.POSITIVE_INFINITY])(
    "throws for an estimated row height of %s",
    (estimatedRowHeight) => {
      expect(() => virtualizeRows({ estimatedRowHeight })).toThrow(
        "virtualizeRows requires a positive estimatedRowHeight, in pixels",
      );
    },
  );

  it("answers a frozen descriptor with nothing an application can read", () => {
    const virtualization = virtualizeRows({ estimatedRowHeight: 24 });

    expect(Object.isFrozen(virtualization)).toBe(true);
    expect(Object.keys(virtualization)).toEqual([]);
    expect(JSON.stringify(virtualization)).toBe("{}");
  });
});
