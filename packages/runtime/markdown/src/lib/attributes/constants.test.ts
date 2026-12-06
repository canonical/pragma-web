import { urlAttributes } from "html-url-attributes";
import { describe, expect, it } from "vitest";
import { URL_ATTRIBUTE_NAMES } from "./constants.js";

describe("URL_ATTRIBUTE_NAMES", () => {
  it("lists every URL attribute html-url-attributes publishes, but icon", () => {
    expect([...URL_ATTRIBUTE_NAMES].sort()).toEqual(
      [
        ...Object.keys(urlAttributes)
          .map((name) => name.toLowerCase())
          .filter((name) => name !== "icon"),
        "background",
        "longdesc",
      ].sort(),
    );
  });
});
