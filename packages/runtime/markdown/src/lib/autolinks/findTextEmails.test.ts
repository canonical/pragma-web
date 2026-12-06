import { describe, expect, it } from "vitest";
import findTextEmails from "./findTextEmails.js";

describe("findTextEmails", () => {
  it("finds an address at the start of a run of address characters", () => {
    expect(findTextEmails("x a.b+c@d-e.example y")).toEqual([
      { text: "x " },
      { text: "a.b+c@d-e.example", href: "mailto:a.b+c@d-e.example" },
      { text: " y" },
    ]);
  });

  it("leaves an address after mailto: or xmpp:, which are links of their own", () => {
    for (const text of [
      "mailto:a@b.example",
      "(xmpp:a@b.example",
      "@mailto:a@b.example",
    ]) {
      expect(findTextEmails(text)).toEqual(
        text.startsWith("@")
          ? [
              { text: "@mailto:" },
              { text: "a@b.example", href: "mailto:a@b.example" },
            ]
          : [{ text }],
      );
    }
    expect(findTextEmails("xmailto:a@b.example")).toEqual([
      { text: "xmailto:" },
      { text: "a@b.example", href: "mailto:a@b.example" },
    ]);
  });

  it("leaves an address whose domain is no domain", () => {
    expect(findTextEmails("-a@b.c1 +a@b.c1")).toEqual([
      { text: "-a@b.c1 +a@b.c1" },
    ]);
    expect(findTextEmails("a@b a@.c a@b.")).toEqual([
      { text: "a@b a@.c a@b." },
    ]);
  });
});
