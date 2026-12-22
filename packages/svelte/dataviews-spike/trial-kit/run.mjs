/** Drives the built trial app; prints what each step saw. */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(new URL("../package.json", import.meta.url));
const { chromium } = require("playwright");
const PORT = 4517;
const server = spawn(process.execPath, ["build/index.js"], {
  cwd: new URL(".", import.meta.url),
  env: { ...process.env, PORT: String(PORT) },
  stdio: "inherit",
});
const base = `http://localhost:${PORT}`;
for (let tries = 0; tries < 50; tries += 1) {
  if (
    await fetch(base).then(
      (r) => r.ok,
      () => false,
    )
  )
    break;
  await new Promise((resolve) => setTimeout(resolve, 100));
}
const browser = await chromium.launch();
const context = await browser.newContext();
context.setDefaultTimeout(4000);
try {
  for (const route of ["load", "shallow"]) {
    const page = await context.newPage();
    const requests = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (/__data|\/rows|\/load|\/shallow/.test(url.pathname))
        requests.push(url.pathname + url.search);
    });
    page.on("pageerror", (error) => console.log("PAGE ERROR", error.message));
    page.on("console", (message) => {
      if (message.type() !== "log") console.log("CONSOLE", message.text());
    });
    const see = async (step) => {
      await page.waitForTimeout(150);
      if ((await page.locator("#url").count()) === 0)
        console.log("LOST", page.url(), await page.content());
      const text = (selector) => page.locator(selector).first().textContent();
      console.log(
        `${route} | ${step}\n   `,
        JSON.stringify({
          address: new URL(page.url()).search,
          "page.url": await text("#url"),
          "page.shallow": await text("#shallow"),
          loads: await text("#runs"),
          core: await text("#page"),
          pending: await text("#pending"),
          first: await text("tbody tr:first-child > *"),
          input: await page.inputValue("#search"),
          scroll: await page.evaluate(() => scrollY),
          focus: await page.evaluate(() => document.activeElement?.id),
          history: await page.evaluate(() => history.length),
          requests: requests.splice(0),
        }),
      );
    };
    const html = await (await fetch(`${base}/${route}?size=5`)).text();
    console.log(route, "server rows", html.match(/<tr /g)?.length);
    await page.goto(`${base}/${route}?size=5`, { waitUntil: "networkidle" });
    await see("loaded");
    await page.evaluate(() => scrollTo(0, 40));
    await page.click("#sort");
    await see("sort by command");
    await page.click("#next");
    await see("next page");
    await page.goBack();
    await see("Back");
    await page.goForward();
    await see("Forward");
    await page.click("#refresh");
    await see("refresh");
    await page.click("#search");
    await page.keyboard.type("slow");
    await page.keyboard.press("Control+A");
    await page.keyboard.type("node-1", { delay: 5 });
    await page.waitForTimeout(700);
    await see("typed over a slow load");
    await page.click("#link");
    await see("link");
    await page.click("#submit");
    await see("GET form");
    await page.click("#away");
    await page.waitForTimeout(100);
    await page.goBack();
    await page.waitForTimeout(200);
    await see("away and Back");
    // Two moves within one task: the first goto is superseded.
    await page.evaluate(() => {
      document.querySelector("#sort").click();
      document.querySelector("#next").click();
    });
    await see("two moves in one task");
    await page.reload({ waitUntil: "networkidle" });
    await see("reload");
    const hold = (held) =>
      page.evaluate((value) => {
        document.body.dataset.held = value;
      }, held);
    await hold("1");
    await page.click("#next");
    await see("next page while navigation is held");
    await hold("");
    if (route === "load") {
      await page.fill("#search", "boom");
      await page.waitForTimeout(300);
      console.log(
        "load fails |",
        new URL(page.url()).search,
        (await page.locator("body").innerText()).slice(0, 80),
      );
    }
    await page.close();
  }
  const quiet = await browser.newContext({ javaScriptEnabled: false });
  const page = await quiet.newPage();
  await page.goto(`${base}/load?size=5`);
  await page.click("#link");
  console.log(
    "no JS link",
    page.url(),
    await page.locator("tbody tr > *").first().textContent(),
  );
  await page.click("#submit");
  console.log(
    "no JS form",
    page.url(),
    await page.locator("tbody tr > *").first().textContent(),
  );
} finally {
  await browser.close();
  server.kill();
}
