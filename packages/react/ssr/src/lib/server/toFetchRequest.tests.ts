import {
  createServer,
  type IncomingMessage,
  type RequestListener,
  type Server,
} from "node:http";
import { type AddressInfo, connect } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { toFetchRequest } from "./toFetchRequest.js";

const ORIGIN = "https://example.test";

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
      request = toFetchRequest(req, res, ORIGIN);
      res.end();
    });

    await fetch(`${base}/a/b?x=1`, {
      headers: [
        ["accept-language", "fr"],
        ["x-many", "1"],
        ["x-many", "2"],
      ],
    });

    expect(request?.url).toBe(`${ORIGIN}/a/b?x=1`);
    expect(request?.method).toBe("GET");
    expect(request?.headers.get("accept-language")).toBe("fr");
    expect(request?.headers.get("x-many")).toBe("1, 2");
  });

  it("streams the body of a request that carries one", async () => {
    let body: Promise<string> = Promise.resolve("");
    const base = await listen((req, res) => {
      body = toFetchRequest(req, res, ORIGIN).text();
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
      request = toFetchRequest(req, res, ORIGIN);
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
      request = toFetchRequest(req, res, ORIGIN);
      res.end("done");
    });

    await (await fetch(`${base}/`)).text();

    expect(request?.signal.aborted).toBe(false);
  });

  it("takes the host and scheme from origin, never from the request", async () => {
    let request: Request | undefined;
    const base = await listen((req, res) => {
      request = toFetchRequest(req, res, ORIGIN);
      res.end();
    });
    const { port } = new URL(base);

    // A raw request, so the path keeps its leading // and the Host header
    // says what an attacker wants.
    await new Promise<void>((resolve) => {
      const socket = connect(Number(port), "localhost", () => {
        socket.end(
          "GET //evil.com/preferences HTTP/1.1\r\nHost: evil.com\r\nConnection: close\r\n\r\n",
        );
      });
      socket.on("data", () => {});
      socket.on("close", () => resolve());
    });

    expect(request?.url).toBe(`${ORIGIN}//evil.com/preferences`);
    expect(new URL(request?.url ?? "").host).toBe("example.test");
  });

  it("rejects a request target that is not a path with a URIError", () => {
    expect(() =>
      toFetchRequest(
        { headers: {}, url: "http://evil.com/x" } as IncomingMessage,
        { on: () => {} } as never,
        ORIGIN,
      ),
    ).toThrow(URIError);
  });

  it("falls back to GET and / without a method or URL", () => {
    const request = toFetchRequest(
      { headers: {}, method: undefined, url: undefined } as IncomingMessage,
      { on: () => {} } as never,
      "http://localhost:5174/ignored",
    );

    expect(request.url).toBe("http://localhost:5174/");
    expect(request.method).toBe("GET");
  });
});
