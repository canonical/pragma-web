import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown } from "../../index.js";

/** Documents that try to smuggle an executable URL or a raw element. */
const hostileInputs: readonly (readonly [string, string])[] = [
  ["javascript: link", "[x](javascript:alert(1))"],
  ["mixed-case scheme", "[x](JaVaScRiPt:alert(1))"],
  ["entity-encoded scheme", "[x](jav&#x09;ascript:alert(1))"],
  ["vbscript: link", "[x](vbscript:msgbox)"],
  ["data:text/html link", "[x](data:text/html,<script>alert(1)</script>)"],
  [
    "data:image/svg+xml image",
    "![x](data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=)",
  ],
  ["javascript: autolink", "<javascript:alert(1)>"],
  ["reference definition", "[x][r]\n\n[r]: javascript:alert(1)"],
  ["raw script", "<script>alert(1)</script>"],
  ["raw img with onerror", "hi <img src=x onerror=alert(1)>"],
  ["raw iframe", "<iframe src=//evil></iframe>"],
  ["raw anchor", '<a href="javascript:alert(1)">x</a>'],
];

const EXECUTABLE_URL = /^\s*(javascript|vbscript|data):/i;

describe("hostile inputs", () => {
  describe.each([true, false])("sanitize: %s", (sanitize) => {
    it.each(hostileInputs)("renders %s inert", (_name, source) => {
      const { container } = render(
        <Markdown source={source} sanitize={sanitize} />,
      );

      const urls = Array.from(
        container.querySelectorAll("[href], [src]"),
      ).flatMap((element) => [
        element.getAttribute("href") ?? "",
        element.getAttribute("src") ?? "",
      ]);
      expect(urls.filter((url) => EXECUTABLE_URL.test(url))).toEqual([]);
      expect(container.querySelector("script, iframe")).toBeNull();
      expect(container.querySelector("[onerror]")).toBeNull();
      expect(container.querySelector("img[src='x']")).toBeNull();
    });
  });
});
