import { describe, expect, it } from "vitest";
import readHtmlDirection from "./readHtmlDirection.js";

describe("readHtmlDirection", () => {
  it("defaults to ltr without a document", () => {
    expect(readHtmlDirection()).toBe("ltr");
  });
});
