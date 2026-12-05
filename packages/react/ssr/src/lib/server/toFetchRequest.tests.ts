import {
  createServer,
  type IncomingMessage,
  type RequestListener,
  type Server,
} from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { toFetchRequest } from "./toFetchRequest.js";

let server: Server | undefined;

afterEach(() => {
  server?.close();
  server = undefined;
});

/** Start a server with `listener`, resolving with its base URL. */
async function listen(listener: RequestListener): Promise<string> {
  const started = createServer(listener);
  server = started;
  await new Promise<void>((resolve) => started.listen(0, resolve));

  return `http://localhost:${(started.address() as AddressInfo).port}`;
}

describe("toFetchRequest", () => {
  it("carries the URL, method and headers, repeated ones included", async () => {
    let request: Request | undefined;
    const base = await listen((req, res) => {
      request = toFetchRequest(req, res);
      res.end();
    });

    await fetch(`${base}/a/b?x=1`, {
      headers: [
        ["accept-language", "fr"],
        ["x-many", "1"],
        ["x-many", "2"],
      ],
    });

    expect(request?.url).toBe(`${base}/a/b?x=1`);
    expect(request?.method).toBe("GET");
    expect(request?.headers.get("accept-language")).toBe("fr");
    expect(request?.headers.get("x-many")).toBe("1, 2");
  });

  it("streams the body of a request that carries one", async () => {
    let body: Promise<string> = Promise.resolve("");
    const base = await listen((req, res) => {
      body = toFetchRequest(req, res).text();
      void body.then(() => res.end());
    });

    await fetch(`${base}/form`, { method: "POST", body: "theme=dark" });

    await expect(body).resolves.toBe("theme=dark");
  });

  it("aborts its signal when the client goes away first", async () => {
    let request: Request | undefined;
    let markClosed: () => void = () => {};
    const closed = new Promise<void>((resolve) => {
      markClosed = resolve;
    });
    const base = await listen((req, res) => {
      request = toFetchRequest(req, res);
      res.on("close", markClosed);
    });
    const client = new AbortController();
    const pending = fetch(`${base}/slow`, { signal: client.signal }).catch(
      () => undefined,
    );

    await new Promise((resolve) => setTimeout(resolve, 50));
    client.abort();
    await pending;
    await closed;

    expect(request?.signal.aborted).toBe(true);
  });

  it("does not abort its signal once the response has finished", async () => {
    let request: Request | undefined;
    const base = await listen((req, res) => {
      request = toFetchRequest(req, res);
      res.end("done");
    });

    await (await fetch(`${base}/`)).text();

    expect(request?.signal.aborted).toBe(false);
  });

  it("falls back to localhost and / without a Host header or URL", () => {
    const request = toFetchRequest(
      { headers: {}, method: undefined, url: undefined } as IncomingMessage,
      { on: () => {} } as never,
    );

    expect(request.url).toBe("http://localhost/");
    expect(request.method).toBe("GET");
  });
});
