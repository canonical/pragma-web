import { describe, expect, it } from "vitest";
import sanitizeUrl from "./sanitizeUrl.js";

describe("sanitizeUrl", () => {
  it.each([
    "https://example.com/a?b=c#d",
    "http://example.com",
    "HTTPS://EXAMPLE.COM",
    "mailto:someone@example.com",
    "xmpp:someone@example.com",
    "irc://irc.example.com/channel",
    "ircs://irc.example.com/channel",
    "/docs/page",
    "./page",
    "../page",
    "page.html",
    "#user-content-fn-1",
    "?tab=readme",
    "./a:b",
    "#x:y",
    "?q=a:b",
    "",
  ])("keeps %s", (url) => {
    expect(sanitizeUrl(url)).toBe(url);
  });

  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "vbscript:msgbox",
    "data:text/html,<script>alert(1)</script>",
    "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
    "tel:+441234567890",
    "file:///etc/passwd",
    " javascript:alert(1)",
  ])("empties %s", (url) => {
    expect(sanitizeUrl(url)).toBe("");
  });
});
