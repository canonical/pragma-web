/**
 * Counts what each move of the address asks of SvelteKit's `load`. Build first.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const { chromium } = createRequire(new URL("../package.json", import.meta.url))(
  "playwright",
);
const PORT = "4516";
const server = spawn(process.execPath, ["build/index.js"], {
  cwd: new URL(".", import.meta.url),
  env: { ...process.env, PORT },
});
await new Promise((resolve) => server.stdout.once("data", resolve));
const browser = await chromium.launch();
const visit = async (path, steps) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  let requests = [];
  page.on("pageerror", ({ message }) => console.log("   ERROR", message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (request.isNavigationRequest() || url.pathname.endsWith("__data.json")) {
      url.searchParams.delete("x-sveltekit-invalidated");
      requests.push(url.search || "bare");
    }
  });
  console.log(path);
  const run = async (name, act) => {
    requests = [];
    try {
      await act(page);
    } catch (error) {
      console.log("  ", name, "| FAILED", error.message.split("\n")[0]);
      return;
    }
    await page.waitForTimeout(350);
    const text = (selector) => page.locator(selector).first().textContent();
    console.log(
      "  ",
      name,
      `| ${requests.length} asked`,
      JSON.stringify({
        requests,
        address: new URL(page.url()).search,
        kit: await text("#url"),
        first: (await text("tbody tr:first-child > *")).trim(),
        pending: await text("#pending"),
        history: await page.evaluate(() => history.length),
      }).replaceAll(/v-[\w-]+|[\da-f]{8}-[\da-f-]{27}/g, "ID"),
    );
  };
  await run("open", (page) =>
    page.goto(`http://localhost:${PORT}${path}`, { waitUntil: "networkidle" }),
  );
  for (const [name, act] of steps) await run(name, act);
  await context.close();
};
const back = ["Back", (page) => page.goBack()];
const forward = ["Forward", (page) => page.goForward()];
const refresh = ["refresh", (page) => page.click("#refresh")];
const sort = ["sort", (page) => page.click("#sort")];
const reload = ["reload", (page) => page.reload({ waitUntil: "networkidle" })];

const saveAs = (name) => [
  `save as ${name}`,
  async (page) => {
    await page.locator("[commandfor$=save-as][command=show-modal]").click();
    await page.keyboard.type(name);
    await page.keyboard.press("Enter");
  },
];
const clear = [
  "clear",
  (page) => page.locator(".data-views-query-bar .button.clear").click(),
];

try {
  await visit("/load", [refresh, sort, back, refresh, forward, reload]);
  await visit("/load?size=5", [refresh, sort, back]);
  await visit("/load?page=1&size=5&table.machines.hidden=label", [
    refresh,
    sort,
    back,
  ]);
  const photo = ["open a photo", (page) => page.click("#modal")];
  await visit("/load", [photo, back, sort, back]);
  await visit("/initial", [refresh, sort, back]);
  await visit("/initial", [clear, refresh, back, forward, reload]);
  await visit("/initial?size=5", [refresh]);
  await visit("/initial?name__contains=node-1", [refresh, sort, back]);
  await visit("/initial-read", [refresh, sort, back, clear, refresh]);
  await visit("/views?page=1&size=5", [
    saveAs("One"),
    saveAs("Two"),
    [
      "open One",
      (page) =>
        page
          .locator(".data-views-saved-views select")
          .selectOption({ label: "One" }),
    ],
    refresh,
    back,
    back,
    back,
    forward,
  ]);
  await visit("/views?page=1&size=5", [
    saveAs("Mine"),
    refresh,
    back,
    forward,
    sort,
    back,
    [
      "delete the view",
      async (page) => {
        await page.locator("[commandfor$=remove][command=show-modal]").click();
        await page.locator("dialog[open] button.destructive").click();
      },
    ],
    refresh,
    sort,
    back,
    back,
    reload,
  ]);
  await visit("/views?page=1&size=5", [
    saveAs("Mine"),
    photo,
    back,
    reload,
    back,
  ]);
  await visit("/views?page=1&size=5", [
    [
      "a view saved while a filter still loads",
      async (page) => {
        await page.locator("[commandfor$=save-as][command=show-modal]").click();
        await page.keyboard.type("Slow");
        await page.evaluate(() => {
          const search = document.querySelector("#search");
          search.value = "slow";
          search.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await page.keyboard.press("Enter");
        await page.waitForTimeout(900);
      },
    ],
  ]);
} finally {
  await browser.close();
  // It would wait for the browser's open connections.
  server.kill("SIGKILL");
}
