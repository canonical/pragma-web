import { describe, expect, it } from "vitest";
import readPlainText from "./readPlainText.js";

describe("readPlainText", () => {
  it("reads any run of white space as one space, and none at the ends", () => {
    expect(readPlainText(" 64\u00a0GiB \n of memory ")).toBe(
      "64 GiB of memory",
    );
  });
});
