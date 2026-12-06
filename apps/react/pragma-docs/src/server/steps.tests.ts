// @vitest-environment node

import { describe, expect, it, vi } from "vitest";
import createSitemapRenderer from "../sitemap/renderer.js";
import {
  answerFailure,
  answerSitemap,
  rejectMalformedPath,
  rejectUnreadableUrl,
} from "./steps.js";

/** A request whose URL is not one, as a server builds it from `Host: a b`. */
const unreadable = { url: "http://a b/" } as Request;

describe("the servers' steps", () => {
  it("answer 400 to a URL that cannot be read and to a path that does not decode", async () => {
    expect(rejectUnreadableUrl(unreadable)?.status).toBe(400);
    expect(rejectUnreadableUrl(new Request("http://localhost/"))).toBeNull();
    expect(
      rejectMalformedPath(new Request("http://localhost/components/%ZZ"))
        ?.status,
    ).toBe(400);
    expect(
      rejectMalformedPath(new Request("http://localhost/components/ds%3AX")),
    ).toBeNull();
  });

  it("answer the sitemap with absolute addresses on the site's origin", async () => {
    const response = await answerSitemap(
      new Request("http://localhost/sitemap.xml"),
      "https://docs.example",
      createSitemapRenderer,
    );

    expect(response?.status).toBe(200);
    expect(response?.headers.get("content-type")).toContain("xml");
    expect(await response?.text()).toContain(
      "<loc>https://docs.example/components</loc>",
    );
    expect(
      await answerSitemap(
        new Request("http://localhost/components"),
        "https://docs.example",
        createSitemapRenderer,
      ),
    ).toBeNull();
  });

  it("drop a client that went away without reporting it", () => {
    const controller = new AbortController();
    controller.abort();
    const request = new Request("http://localhost/", {
      signal: controller.signal,
    });
    const report = vi.fn();

    const response = answerFailure(request, controller.signal.reason, report);

    expect(response.status).toBe(200);
    expect(report).not.toHaveBeenCalled();
  });

  it("answer 400 to a URIError, and 500 with no stack to anything else", async () => {
    const report = vi.fn();
    const request = new Request("http://localhost/");

    expect(answerFailure(request, new URIError("bad"), report).status).toBe(
      400,
    );
    const failed = answerFailure(
      request,
      new Error("at /srv/secret.ts"),
      report,
    );

    expect(failed.status).toBe(500);
    expect(await failed.text()).toBe("Internal server error");
    expect(report).toHaveBeenCalledTimes(1);
  });
});
