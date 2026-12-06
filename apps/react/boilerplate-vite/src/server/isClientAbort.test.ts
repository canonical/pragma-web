import { describe, expect, it } from "vitest";
import isClientAbort from "./isClientAbort.js";

function abortedRequest(): Request {
  const controller = new AbortController();
  controller.abort();

  return new Request("http://localhost/catalog", {
    signal: controller.signal,
  });
}

describe("isClientAbort", () => {
  it("recognises the abort of a request whose client has gone", () => {
    const request = abortedRequest();

    expect(isClientAbort(request, request.signal.reason)).toBe(true);
  });

  it("recognises the abort the page step throws", () => {
    const request = abortedRequest();
    let thrown: unknown;

    try {
      request.signal.throwIfAborted();
    } catch (error) {
      thrown = error;
    }

    expect(isClientAbort(request, thrown)).toBe(true);
  });

  it("recognises a request body that failed because the client left (Node)", () => {
    const reset = Object.assign(new Error("aborted"), { code: "ECONNRESET" });

    expect(isClientAbort(abortedRequest(), reset)).toBe(true);
    expect(
      isClientAbort(abortedRequest(), new TypeError("body", { cause: reset })),
    ).toBe(true);
  });

  it("recognises a request body that failed because the client left (Bun)", () => {
    expect(
      isClientAbort(
        abortedRequest(),
        new DOMException("The connection was closed.", "AbortError"),
      ),
    ).toBe(true);
  });

  it("does not hide a connection reset while the client is still there", () => {
    const reset = Object.assign(new Error("aborted"), { code: "ECONNRESET" });

    expect(isClientAbort(new Request("http://localhost/"), reset)).toBe(false);
  });

  it("does not hide a real error thrown after the client has gone", () => {
    expect(isClientAbort(abortedRequest(), new TypeError("a bug"))).toBe(false);
  });

  it("does not hide an abort error while the client is still there", () => {
    const request = new Request("http://localhost/catalog");

    expect(
      isClientAbort(request, new DOMException("aborted", "AbortError")),
    ).toBe(false);
  });

  it("is false without a request", () => {
    expect(isClientAbort(undefined, new Error("early"))).toBe(false);
  });
});
