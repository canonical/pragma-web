import { EventEmitter } from "node:events";
import { createServer, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { sendFetchResponse } from "./sendFetchResponse.js";

let server: Server | undefined;

afterEach(() => {
  server?.close();
  server = undefined;
});

/** Serve every request with `answer`, and fetch one. */
async function serve(answer: () => Response): Promise<Response> {
  server = createServer((_req, res) => {
    void sendFetchResponse(res, answer());
  });
  await new Promise<void>((resolve) => server?.listen(0, resolve));
  const { port } = server.address() as AddressInfo;

  return fetch(`http://localhost:${port}/`, { redirect: "manual" });
}

describe("sendFetchResponse", () => {
  it("writes the status, headers and streamed body", async () => {
    const response = await serve(
      () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode("<p>one</p>"));
              controller.enqueue(new TextEncoder().encode("<p>two</p>"));
              controller.close();
            },
          }),
          { status: 404, headers: { "content-type": "text/html" } },
        ),
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toBe("text/html");
    expect(await response.text()).toBe("<p>one</p><p>two</p>");
  });

  it("keeps each Set-Cookie separate and sends a response with no body", async () => {
    const headers = new Headers({ location: "/" });
    headers.append("set-cookie", "a=1; Path=/");
    headers.append("set-cookie", "b=2; Path=/");
    const response = await serve(
      () => new Response(null, { status: 303, headers }),
    );

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/");
    expect(response.headers.getSetCookie()).toEqual([
      "a=1; Path=/",
      "b=2; Path=/",
    ]);
  });

  it("waits for the connection to drain before writing more", async () => {
    const written: string[] = [];
    const response = Object.assign(new EventEmitter(), {
      statusCode: 0,
      setHeader: () => {},
      write(chunk: Uint8Array) {
        written.push(new TextDecoder().decode(chunk));
        // Full after the first chunk, drained a moment later.
        if (written.length === 1) {
          setTimeout(() => response.emit("drain"), 10);
          return false;
        }
        return true;
      },
      end: () => {},
    });

    await sendFetchResponse(
      response as unknown as ServerResponse,
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode("a"));
            controller.enqueue(new TextEncoder().encode("b"));
            controller.close();
          },
        }),
      ),
    );

    expect(written).toEqual(["a", "b"]);
  });

  it("throws when the body fails after the headers are sent", async () => {
    const response = Object.assign(new EventEmitter(), {
      statusCode: 0,
      setHeader: () => {},
      write: () => true,
      end: () => {},
    });
    const failure = new Error("stream broke");

    await expect(
      sendFetchResponse(
        response as unknown as ServerResponse,
        new Response(
          new ReadableStream({
            pull(controller) {
              controller.error(failure);
            },
          }),
        ),
      ),
    ).rejects.toThrow("stream broke");
  });
});
