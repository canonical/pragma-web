/** Loads one address many times: does the page survive its first moment? */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const { chromium } = createRequire(new URL("../package.json", import.meta.url))(
  "playwright",
);
const server = spawn(process.execPath, ["build/index.js"], {
  cwd: new URL(".", import.meta.url),
  env: { ...process.env, PORT: "4518" },
});
await new Promise((resolve) => server.stdout.once("data", resolve));
const browser = await chromium.launch();
try {
  for (const path of [
    "load?size=5",
    "shallow?size=5",
    "shallow?page=1&size=5",
  ]) {
    let lost = 0;
    const seen = new Set();
    for (let at = 0; at < 20; at += 1) {
      const page = await browser.newPage();
      page.on("pageerror", (error) => seen.add(error.message));
      page.on("console", (message) => seen.add(message.text()));
      await page.goto(`http://localhost:4518/${path}`, {
        waitUntil: "networkidle",
      });
      if ((await page.locator("#url").count()) === 0) {
        lost += 1;
        seen.add((await page.locator("body").innerText()).slice(0, 80));
      }
      await page.close();
    }
    console.log(path, "lost", lost, "of 20", [...seen]);
  }
} finally {
  await browser.close();
  server.kill();
}
