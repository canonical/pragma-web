/**
 * One check per finding of the review on the adapter, in the real application.
 * `node findings.mjs [build|dev] [slow]`: slow adds 150 ms to every request
 * and runs the processor four times slower.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(new URL("../package.json", import.meta.url));
const { chromium } = require("playwright");
const isDev = process.argv.includes("dev");
const isSlow = process.argv.includes("slow");
const PORT = isDev ? 4520 : 4519;
const base = `http://localhost:${PORT}`;
const server = spawn(
  process.execPath,
  isDev
    ? ["node_modules/vite/bin/vite.js", "dev", "--port", String(PORT)]
    : ["build/index.js"],
  {
    cwd: new URL(".", import.meta.url),
    env: { ...process.env, PORT: String(PORT) },
    stdio: ["ignore", "ignore", "inherit"],
  },
);
for (let tries = 0; tries < 150; tries += 1) {
  if (
    await fetch(base).then(
      (r) => r.ok,
      () => false,
    )
  )
    break;
  await new Promise((resolve) => setTimeout(resolve, 200));
}
const browser = await chromium.launch();
let failed = 0;
const equal = (actual, expected, what) => {
  const [a, b] = [actual, expected].map((value) => JSON.stringify(value));
  if (a !== b) throw new Error(`${what}: ${a}, expected ${b}`);
};
const check = async (name, path, run) => {
  const page = await browser.newPage();
  page.setDefaultTimeout(isDev || isSlow ? 15_000 : 5000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 160)));
  if (isSlow) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.route("**/*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 150));
      await route.continue().catch(() => {});
    });
  }
  const settle = () => page.waitForTimeout(isSlow ? 1200 : 300);
  try {
    await page.goto(base + path, { waitUntil: "networkidle" });
    await settle();
    await run(page, settle);
    equal(errors, [], "page errors");
    console.log("pass |", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL |", name, "|", error.message.split("\n")[0], errors);
  }
  await page.close();
};
const search = (page) => new URL(page.url()).search;
const text = (page, selector) => page.locator(selector).first().textContent();
const first = (page) => text(page, "tbody tr:first-child > *");

for (const mode of ["load"]) {
  await check(
    `3 ${mode}: Back to the entry the page was loaded at`,
    `/${mode}?page=1&size=5`,
    async (page, settle) => {
      await page.click("#sort");
      await settle();
      equal(await first(page), "node-59", "sorted");
      await page.goBack();
      await settle();
      equal(search(page), "?page=1&size=5", "address");
      equal(await first(page), "node-00", "first row after Back");
      await page.goForward();
      await settle();
      equal(await first(page), "node-59", "first row after Forward");
    },
  );
  await check(
    `5 ${mode}: a photo opened over the list, then a sort`,
    `/${mode}?page=1&size=5`,
    async (page, settle) => {
      await page.click("#next");
      await settle();
      await page.click("#modal");
      await settle();
      equal(new URL(page.url()).pathname, "/photo/7", "photo's address");
      equal(await text(page, "#page"), "2", "page under the photo");
      await page.click("#sort");
      await settle();
      equal(new URL(page.url()).pathname, `/${mode}`, "path after the sort");
      equal(await first(page), "node-59", "sorted");
    },
  );
  await check(
    `7 ${mode}: a link clicked over a slow filter`,
    `/${mode}?page=1&size=5`,
    async (page, settle) => {
      await page.evaluate(() => {
        globalThis.seen = [];
        const look = () => {
          const { value } = document.querySelector("#search");
          if (globalThis.seen.at(-1) !== value) globalThis.seen.push(value);
          requestAnimationFrame(look);
        };
        look();
        document.querySelector("#link").href =
          "?name__contains=slow-b&page=1&size=5";
      });
      await page.fill("#search", "slow-a");
      await page.waitForTimeout(100);
      await page.click("#link");
      await page.waitForTimeout(1500);
      await settle();
      equal(
        await page.evaluate(() => globalThis.seen),
        ["", "slow-a", "slow-b"],
        "text in the search box",
      );
    },
  );
  await check(
    `12 ${mode}: a move made while the page hydrates`,
    `/${mode}?size=5`,
    async (page) => {
      equal(await page.locator("table").count(), 1, "tables");
      equal(search(page), "?page=1&size=5", "address");
    },
  );
  await check(
    `overtaken ${mode}: a filter edited before it landed, then Back`,
    `/${mode}?page=1&size=5`,
    async (page, settle) => {
      // The first edit enters history; the second replaces it, in flight.
      await page.fill("#search", "slow-a");
      await page.waitForTimeout(100);
      await page.fill("#search", "node-1");
      await settle();
      await page.waitForTimeout(600);
      equal(await first(page), "node-10", "the second edit");
      await page.goBack();
      await settle();
      equal(search(page), "?page=1&size=5", "one step Back");
      equal(await first(page), "node-00", "rows one step Back");
    },
  );
  await check(
    `refused ${mode}: the page holds the reader, then lets go`,
    `/${mode}?page=1&size=5`,
    async (page, settle) => {
      const hold = (held) =>
        page.evaluate((value) => {
          document.body.dataset.held = value;
        }, held);
      await hold("1");
      await page.click("#next");
      await settle();
      equal(await text(page, "#page"), "1", "page while held");
      equal(await text(page, "#pending"), "false", "pending while held");
      await hold("");
      await page.click("#next");
      await settle();
      equal(await text(page, "#page"), "2", "page once let go");
    },
  );
}
await check(
  "4: page 99 through load, asked by its address",
  "/load?page=99&size=5",
  async (page, settle) => {
    equal(await first(page), "node-55", "rows of the last page");
    await page.click("#refresh");
    await settle();
    equal(await text(page, "#pending"), "false", "pending after a refresh");
    await page.click("#sort");
    await settle();
    equal(await text(page, "#pending"), "false", "pending after a sort");
  },
);
await check(
  "1: status then name, through load",
  "/load?page=1&size=5",
  async (page, settle) => {
    await page.click("#failed");
    await settle();
    await page.fill("#search", "1");
    await settle();
    equal(await text(page, "#pending"), "false", "pending");
    equal(await first(page), "node-01", "first row");
  },
);
await check(
  "refresh: the new page is drawn once, with no older one between",
  "/load?page=1&size=5",
  async (page, settle) => {
    const before = Number(await text(page, "#runs"));
    await page.evaluate(() => {
      globalThis.seen = [];
      const look = () => {
        const [runs, pending] = ["#runs", "#pending"].map(
          (id) => document.querySelector(id).textContent,
        );
        const now = `${runs} ${pending}`;
        if (globalThis.seen.at(-1) !== now) globalThis.seen.push(now);
        requestAnimationFrame(look);
      };
      look();
    });
    await page.click("#refresh");
    await settle();
    equal(
      await page.evaluate(() => globalThis.seen),
      [`${before} false`, `${before} true`, `${before + 1} false`],
      "load's count and pending, frame by frame",
    );
  },
);
await check(
  "6, 8: two providers, plain observe",
  "/twin?page=1&size=5",
  async (page, settle) => {
    const show = async () => {
      await page.click("#show");
      return JSON.parse(await page.getAttribute("#show", "data-state"));
    };
    await page.click("#both");
    await settle();
    equal(
      search(page),
      "?name__contains=1&sort=name__desc&page=1&size=5",
      "address",
    );
    for (let step = 0; step < 3; step += 1) {
      await page.click("#next");
      await settle();
    }
    const both = { sort: 1, filter: 1, page: 4, pending: false };
    equal(await show(), { starts: 2, first: both, second: both }, "state");
  },
);
/** Open a page whose scripts wait until `start` is called. */
const checkBefore = async (name, path, edit, run) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const said = [];
  page.on("pageerror", ({ message }) => said.push(message.slice(0, 160)));
  page.on("console", (message) => {
    // This application serves no icons.
    if (message.text().includes("404")) return;
    if (["warning", "error"].includes(message.type()))
      said.push(message.text());
  });
  let start;
  const started = new Promise((resolve) => {
    start = resolve;
  });
  const requests = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (/__data|\/rows|\/load/.test(pathname)) requests.push(pathname);
  });
  try {
    await page.route("**/*.js", async (route) => {
      await started;
      await route.continue();
    });
    await page.goto(base + path, { waitUntil: "commit" });
    await page.waitForSelector("#page");
    await edit(page);
    start();
    await page.waitForSelector("[data-hydrated]");
    await page.waitForTimeout(400);
    await run(page, requests);
    equal(said, [], "said in the console");
    console.log("pass |", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL |", name, "|", error.message.split("\n")[0], said);
  }
  await context.close();
};
if (!isDev) {
  await checkBefore(
    "hydration: the server's rows stand, and the browser asks for none",
    "/load?page=1&size=5",
    async (page) => equal(await first(page), "node-00", "server's row"),
    async (page, requests) => {
      equal(await page.locator("tbody tr").count(), 5, "rows");
      equal(requests, ["/load"], "requests");
    },
  );
  await checkBefore(
    "hydration: a bare address is spelled in full, without loading the page again",
    "/load",
    async () => {},
    async (page, requests) => {
      equal(search(page), "?page=1&size=50", "address");
      equal(requests, ["/load"], "requests");
    },
  );
  await checkBefore(
    "hydration: text typed in the query bar before scripts applies",
    "/load?page=1&size=5",
    (page) => page.fill("[data-control=entry]", "node-1"),
    async (page) => {
      equal(await page.inputValue("[data-control=entry]"), "node-1", "text");
      equal(
        await page.evaluate(() => document.activeElement?.dataset.control),
        "entry",
        "focus",
      );
    },
  );
  await checkBefore(
    "hydration: text typed in a bound filter before scripts applies",
    "/load?page=1&size=5",
    (page) => page.fill("#search", "node-1"),
    async (page) => {
      equal(await page.inputValue("#search"), "node-1", "text");
      equal(await first(page), "node-10", "first row");
      equal(
        new URL(page.url()).searchParams.get("name__contains"),
        "node-1",
        "address",
      );
    },
  );
  await checkBefore(
    "hydration: a page size chosen before scripts is dropped, not shown as applied",
    "/load?page=1&size=5",
    (page) => page.selectOption(".page-size select", "50"),
    async (page) => {
      equal(await page.inputValue(".page-size select"), "5", "choice");
      equal(await page.locator("tbody tr").count(), 5, "rows");
    },
  );
  await checkBefore(
    "hydration: the heading's link that has the focus hands it to its button",
    "/load?page=1&size=5",
    (page) => page.focus("th a.sort"),
    async (page) =>
      equal(
        await page.evaluate(() => [
          document.activeElement?.tagName,
          document.activeElement?.className,
        ]),
        ["BUTTON", "sort"],
        "focus",
      ),
  );
}
await browser.close();
server.kill("SIGKILL");
console.log(`${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
