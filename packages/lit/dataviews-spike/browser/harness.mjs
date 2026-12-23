import { after, before } from "node:test";
import * as playwright from "playwright";
import { server } from "../dist/server/main.js";

export const browserName = process.env.BROWSER ?? "chromium";
let browser;
export let origin;

before(async () => {
  await new Promise((done) => server.listen(0, done));
  origin = `http://localhost:${server.address().port}`;
  browser = await playwright[browserName].launch();
});
after(async () => {
  await browser.close();
  server.closeAllConnections();
  server.close();
});

/**
 * Opens one page. `held` keeps the page's script back until `release()`, so a
 * test can act on what the server sent before anything hydrates.
 */
export async function open(path, { held = false, change, ...options } = {}) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  const logged = [];
  const requests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") logged.push(message.text());
  });
  page.on("request", (request) => {
    if (request.url().includes("/api/")) requests.push(request.url());
  });
  let release = () => {};
  if (held) {
    const gate = new Promise((done) => {
      release = done;
    });
    await page.route("**/{client,lab,early}.js", async (route) => {
      await gate;
      await route.continue();
    });
  }
  if (change !== undefined) {
    await page.route(origin + path, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: change(await response.text()) });
    });
  }
  await page.goto(origin + path, { waitUntil: held ? "commit" : "load" });
  if (held)
    await page.locator("body > script[src]").waitFor({ state: "attached" });
  return {
    page,
    errors,
    release: () => release(),
    logged,
    requests,
    hydrated: async () => {
      release();
      await page.waitForFunction(() => window.spike !== undefined);
      await page
        .locator('tbody tr input[type="checkbox"]:enabled')
        .first()
        .waitFor();
    },
    ready: async () => {
      release();
      await page.waitForFunction(
        () => (window.lab ?? window.early) !== undefined,
      );
    },
    close: () => context.close(),
  };
}

/** What Chromium itself exposes to assistive technology. */
export async function readAccessibility(page) {
  const session = await page.context().newCDPSession(page);
  const { nodes } = await session.send("Accessibility.getFullAXTree");
  // The protocol lists nodes breadth first; a reader meets them depth first.
  const byId = new Map(nodes.map((node) => [node.nodeId, node]));
  const walk = (node) => [
    node,
    ...(node.childIds ?? []).flatMap((id) =>
      byId.has(id) ? walk(byId.get(id)) : [],
    ),
  ];
  return walk(nodes[0])
    .filter((node) => !node.ignored)
    .map((node) => ({
      role: node.role?.value,
      name: node.name?.value ?? "",
      description: node.description?.value ?? "",
      properties: Object.fromEntries(
        (node.properties ?? []).map(({ name, value }) => [name, value.value]),
      ),
    }));
}
