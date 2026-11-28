import { chromium } from "playwright";
const base = process.argv[2];
const ids = process.argv.slice(3);
const browser = await chromium.launch();
for (const id of ids) {
  const page = await browser.newPage();
  const icons = [];
  page.on("request", (r) => { if (/\/icons\/|\.svg(\?|#|$)/.test(r.url())) icons.push(r.url()); });
  // Block network to the sprite until later, to see first-paint state: measure immediately after DOMContentLoaded too.
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  const stats = await page.evaluate(() => {
    const uses = [...document.querySelectorAll("svg use")];
    return { uses: uses.length, symbols: document.querySelectorAll("svg symbol").length, external: uses.filter((u) => !u.getAttribute("href").startsWith("#")).length };
  });
  console.log(JSON.stringify({ id, iconRequests: icons.length, distinct: new Set(icons).size, ...stats }));
  await page.close();
}
await browser.close();
