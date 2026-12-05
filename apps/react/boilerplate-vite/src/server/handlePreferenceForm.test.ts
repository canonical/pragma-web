import { describe, expect, it } from "vitest";
import handlePreferenceForm, {
  respondToPreferenceForm,
} from "./handlePreferenceForm.js";

const origin = "http://localhost:5174";

function post(pathname: string, body: string, referer?: string) {
  return handlePreferenceForm({
    pathname,
    form: new URLSearchParams(body),
    referer,
    origin,
  });
}

describe("handlePreferenceForm", () => {
  it("stores a pinned theme and returns to the referer", () => {
    expect(post("/preferences", "theme=dark", `${origin}/catalog`)).toEqual({
      status: 303,
      location: "/catalog",
      setCookie: "theme=dark; Path=/; Max-Age=31536000; SameSite=Lax",
    });
  });

  it("clears the theme cookie for system", () => {
    expect(post("/preferences", "theme=system")?.setCookie).toBe(
      "theme=; Path=/; Max-Age=0; SameSite=Lax",
    );
  });

  it("stores a configured locale, and ignores any other", () => {
    expect(post("/language", "locale=ar")?.setCookie).toBe(
      "locale=ar; Path=/; Max-Age=31536000; SameSite=Lax",
    );
    expect(post("/language", "locale=pt")).toEqual({
      status: 303,
      location: "/",
    });
  });

  it("marks the cookies Secure over HTTPS", () => {
    expect(
      handlePreferenceForm({
        pathname: "/preferences",
        form: new URLSearchParams("theme=light"),
        referer: null,
        origin: "https://example.com",
      })?.setCookie,
    ).toMatch(/; Secure$/);
  });

  it("returns only to this origin", () => {
    expect(
      post("/language", "locale=fr", "https://evil.example/")?.location,
    ).toBe("/");
    expect(post("/language", "locale=fr", "not a url")?.location).toBe("/");
  });

  it("returns a path, so a // referer path cannot name another host", () => {
    expect(post("/language", "locale=fr", `${origin}/a?b=1#c`)?.location).toBe(
      "/a?b=1#c",
    );
    expect(
      post("/language", "locale=fr", `${origin}//evil.com/x`)?.location,
    ).toBe("/");
  });

  it("answers no other path", () => {
    expect(post("/contact", "theme=dark")).toBeNull();
  });
});

describe("respondToPreferenceForm", () => {
  function request(path: string, headers: Record<string, string>) {
    return new Request(`http://evil.com${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        ...headers,
      },
      body: "theme=dark",
    });
  }

  it("judges the referer against the site's origin, not the request's host", async () => {
    // The request claims evil.com as its host and refers from there.
    const response = await respondToPreferenceForm(
      request("/preferences", { referer: "http://evil.com/phish" }),
      origin,
    );

    expect(response?.status).toBe(303);
    expect(response?.headers.get("location")).toBe("/");
  });

  it("returns to a same-origin referer, as a path", async () => {
    const response = await respondToPreferenceForm(
      request("/preferences", { referer: `${origin}/catalog` }),
      origin,
    );

    expect(response?.headers.get("location")).toBe("/catalog");
    expect(response?.headers.get("set-cookie")).toMatch(/^theme=dark/);
  });

  it("marks the cookie Secure when the site is served over HTTPS", async () => {
    const response = await respondToPreferenceForm(
      request("/preferences", {}),
      "https://example.com",
    );

    expect(response?.headers.get("set-cookie")).toMatch(/; Secure$/);
  });

  it("passes on any other request", async () => {
    await expect(
      respondToPreferenceForm(request("/catalog", {}), origin),
    ).resolves.toBeNull();
  });
});
