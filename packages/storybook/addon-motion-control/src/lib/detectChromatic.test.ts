import { afterEach, describe, expect, it, vi } from "vitest";
import detectChromatic from "./detectChromatic.js";

const makePage = (userAgent: string, href: string) => ({
  navigator: { userAgent },
  location: { href },
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("detectChromatic", () => {
  it("knows Chromatic by the name of its browser", () => {
    expect(
      detectChromatic(
        makePage("Mozilla/5.0 Chrome/140 Chromatic", "http://localhost/"),
      ),
    ).toBe(true);
  });
  it("knows Chromatic by the page's address", () => {
    expect(
      detectChromatic(
        makePage(
          "Mozilla/5.0 Chrome/140",
          "http://localhost/iframe.html?id=one&chromatic=true",
        ),
      ),
    ).toBe(true);
  });
  it("says no for any other reader", () => {
    expect(
      detectChromatic(
        makePage("Mozilla/5.0 Chrome/140", "http://localhost/iframe.html"),
      ),
    ).toBe(false);
  });
  it("asks the page's own window when given none", () => {
    expect(detectChromatic()).toBe(false);
    vi.stubGlobal("window", makePage("Chromatic", "http://localhost/"));
    expect(detectChromatic()).toBe(true);
  });
  it("says no outside a browser", () => {
    vi.stubGlobal("window", undefined);
    expect(detectChromatic()).toBe(false);
  });
});
