/**
 * The accessibility check of the pages a story draws in a frame: Storybook's
 * accessibility addon reports a frame as passed and never looks inside one.
 * Each framed page is opened as a page of its own, with scripting as the
 * frame has it, and checked there.
 */

import axe from "axe-core";
import { type Browser, expect, type Page, test } from "playwright/test";

/** One page a story draws in a frame. */
type Framed = {
  readonly story: string;
  readonly markup: string;
  /** Whether the frame's browser would run scripts: the sheets ask. */
  readonly scripting: boolean;
};

/** The render phases once a story is drawn, and those it fails in. */
const DRAWN_PHASES = [
  "playing",
  "played",
  "completing",
  "completed",
  "afterEach",
  "finished",
  "errored",
  "aborted",
];

/**
 * WCAG 2.1 A and AA. The rule on a target's size, of 2.2, is left to the
 * design system: its checkbox is smaller than the rule asks for.
 */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** Where a framed page is served: Storybook's own origin, as its sheets are. */
const PAGE_PATH = "/framed-page";

/** Every story the built Storybook indexed. */
const listStories = async (page: Page): Promise<readonly string[]> => {
  const response = await page.request.get("/index.json");
  const index: {
    readonly entries: Readonly<
      Record<string, { readonly id: string; readonly type: string }>
    >;
  } = await response.json();
  return Object.values(index.entries)
    .filter(({ type }) => type === "story")
    .map(({ id }) => id);
};

/**
 * Open one story alone, and read the page of every frame it drew.
 *
 * @throws When the story does not draw.
 * @note Impure: navigates the page.
 */
const readFrames = async (
  page: Page,
  story: string,
): Promise<readonly Framed[]> => {
  await page.goto(`/iframe.html?id=${story}&viewMode=story`);
  const drawn = await page.waitForFunction((phases) => {
    const phase = (
      window as {
        readonly __STORYBOOK_PREVIEW__?: {
          readonly currentRender?: { readonly phase?: string };
        };
      }
    ).__STORYBOOK_PREVIEW__?.currentRender?.phase;
    return phase !== undefined && phases.includes(phase) ? phase : null;
  }, DRAWN_PHASES);
  expect(["errored", "aborted"], `${story} draws`).not.toContain(
    await drawn.jsonValue(),
  );
  // A locator looks through shadow roots by itself.
  const frames = await page
    .locator("#storybook-root iframe[srcdoc]")
    .evaluateAll((elements) =>
      (elements as HTMLIFrameElement[]).map((frame) => ({
        markup: frame.srcdoc,
        scripting: frame.sandbox.contains("allow-scripts"),
      })),
    );
  return frames.map((frame) => ({ story, ...frame }));
};

/** What the check keeps on a framed page's window while it runs. */
type Checking = Window & {
  readonly axe: typeof axe;
  /** What axe waits for a timer to run. */
  waiting: (() => void)[];
  broken?: readonly string[];
};

/**
 * Run axe in a page, and list the rules it breaks. A page with scripting off
 * runs what it is asked to and never a timer, which axe works through: each
 * reading runs what waits for one.
 *
 * @note Impure: runs axe in the page.
 */
const runAxe = async (page: Page): Promise<readonly string[]> => {
  await page.evaluate(() => {
    const checking = window as unknown as Checking;
    checking.waiting = [];
    window.setTimeout = ((run: () => void) =>
      checking.waiting.push(run)) as unknown as typeof window.setTimeout;
  });
  await page.evaluate(axe.source);
  await page.evaluate((values) => {
    const checking = window as unknown as Checking;
    void checking.axe
      .run(document, { runOnly: { type: "tag", values } })
      .then(({ violations }) => {
        checking.broken = violations.flatMap(({ id, nodes }) =>
          nodes.map(({ target }) => `${id} at ${target.join(" ")}`),
        );
      });
  }, TAGS);
  let broken: readonly string[] | undefined;
  await expect
    .poll(
      async () => {
        broken = await page.evaluate(() => {
          const checking = window as unknown as Checking;
          for (const run of checking.waiting.splice(0)) {
            run();
          }
          return checking.broken;
        });
        return broken;
      },
      { message: "axe finishes", intervals: [10], timeout: 60_000 },
    )
    .toBeDefined();
  return broken ?? [];
};

/**
 * Open a framed page as a page of its own, and list the rules it breaks.
 *
 * @note Impure: opens and closes a browser context.
 */
const listViolations = async (
  browser: Browser,
  baseURL: string | undefined,
  { markup, scripting, story }: Framed,
): Promise<readonly string[]> => {
  const context = await browser.newContext({
    ...(baseURL === undefined ? {} : { baseURL }),
    javaScriptEnabled: scripting,
  });
  const page = await context.newPage();
  await page.route(`**${PAGE_PATH}`, (route) =>
    route.fulfill({ contentType: "text/html", body: markup }),
  );
  await page.goto(PAGE_PATH);
  const broken = await runAxe(page);
  await context.close();
  return broken.map((rule) => `${story}: ${rule}`);
};

test("the pages framed in the stories break no accessibility rule a machine checks", async ({
  baseURL,
  browser,
  page,
}) => {
  // It opens every story: which ones hold a frame is found by looking.
  test.setTimeout(20 * 60_000);
  const framed: Framed[] = [];
  for (const story of await listStories(page)) {
    framed.push(...(await readFrames(page, story)));
  }
  expect(framed.length, "stories that draw a framed page").toBeGreaterThan(0);

  const broken: string[] = [];
  for (const one of framed) {
    broken.push(...(await listViolations(browser, baseURL, one)));
  }

  console.info(`${framed.length} framed pages checked`);
  expect(broken).toEqual([]);
});
