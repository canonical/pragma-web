import { describe, expect, it } from "vitest";
import writeDateTime from "./writeDateTime.js";

const VALUE = "2024-06-15T10:00:00Z";
const NOW = Date.UTC(2024, 5, 15, 12);

describe("writeDateTime", () => {
  it("shows the absolute form, with the relative one as its alternate", () => {
    expect(writeDateTime(VALUE, "absolute", { timeZone: "UTC" }, NOW)).toEqual({
      display: expect.stringMatching(/^Jun 15, 2024, 10:00\sAM$/u),
      alternate: "2 hours ago",
    });
  });

  it("shows the relative form, with the absolute one as its alternate", () => {
    expect(writeDateTime(VALUE, "relative", { timeZone: "UTC" }, NOW)).toEqual({
      display: "2 hours ago",
      alternate: expect.stringMatching(/^Jun 15, 2024, 10:00\sAM$/u),
    });
  });

  it("writes in the locale the formats name, and English without one", () => {
    expect(
      writeDateTime("2024-06-15", "absolute", { locale: "de" }, NOW).display,
    ).toBe("15.06.2024");
    expect(writeDateTime("2024-06-15", "absolute", {}, NOW).display).toBe(
      "Jun 15, 2024",
    );
  });

  it("writes through the formats' own writers, handing them the locale", () => {
    expect(
      writeDateTime(
        VALUE,
        "absolute",
        {
          locale: "fr",
          formatAbsolute: (value, locale) => `abs:${value}:${locale}`,
          formatRelative: (value, now, locale) =>
            `rel:${value}:${now}:${locale}`,
        },
        NOW,
      ),
    ).toEqual({
      display: `abs:${VALUE}:fr`,
      alternate: `rel:${VALUE}:${NOW}:fr`,
    });
  });

  it("falls back to the absolute form where the relative one writes nothing", () => {
    const { display, alternate } = writeDateTime(
      VALUE,
      "relative",
      { formatRelative: () => "" },
      NOW,
    );
    expect(display).not.toBe("");
    expect(alternate).toBe(display);
  });

  it("writes nothing for a value the core reads no instant from", () => {
    expect(writeDateTime("not a date", "absolute", {}, NOW)).toEqual({
      display: "",
      alternate: "",
    });
  });
});
