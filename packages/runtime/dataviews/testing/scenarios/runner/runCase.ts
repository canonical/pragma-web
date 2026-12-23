import type {
  CaseControl,
  CaseExpectation,
  CaseGiven,
  PageStep,
  ScenarioCase,
} from "../cases/index.js";
import type { Scenario, ScenarioDriver } from "../types.js";
import createScenarioStage from "./createScenarioStage.js";
import findControl from "./findControl.js";
import listMismatches from "./listMismatches.js";
import type { ListedControl } from "./types.js";

/** The control a step acts on, or a failure naming what is there instead. */
const reach = (driver: ScenarioDriver, control: CaseControl): ListedControl => {
  const found = findControl(driver, control);
  if (found === undefined) {
    throw new Error(
      `no ${JSON.stringify(control)} to reach; there: ${JSON.stringify(driver.list(control[0]))}`,
    );
  }
  return found;
};

/** Do what the reader does in one step. */
const act = (driver: ScenarioDriver, step: PageStep): void => {
  if ("press" in step) driver.press(reach(driver, step.press));
  else if ("focus" in step) driver.focus(reach(driver, step.focus));
  else if ("type" in step) driver.type(reach(driver, step.on), step.type);
  else if ("key" in step) {
    const { on, ...key } = step;
    driver.pressKey(on === undefined ? null : reach(driver, on), key);
  } else if ("leave" in step) driver.leave();
  else if ("resize" in step) driver.resize(step.resize);
  else driver.hydrate();
};

/** Whether a step is the reader's or the page's, not the world's. */
const isPageStep = (step: object): step is PageStep =>
  ["press", "focus", "type", "key", "leave", "resize", "hydrate"].some(
    (verb) => verb in step,
  );

/** What the mount was refused with, where the case expects it to be. */
const checkRefusal = async (
  wanted: string,
  mount: () => ScenarioDriver | Promise<ScenarioDriver>,
): Promise<void> => {
  let driver: ScenarioDriver;
  try {
    driver = await mount();
  } catch (error) {
    if (String(error).includes(wanted)) return;
    throw error;
  }
  driver.dispose();
  throw new Error(`mounted, though wanted to fail: ${wanted}`);
};

/**
 * Run one case over the page a binding mounts: do each step, let the page
 * settle after it, and compare what then holds with what the case expects.
 *
 * @throws With every expectation that did not hold.
 * @note Impure: drives the page, and disposes it.
 */
export default async function runCase(
  { given, steps, expect }: ScenarioCase,
  mount: Parameters<Scenario["run"]>[0],
): Promise<void> {
  const stage = createScenarioStage(given);
  // A server's page counts from its first drawing: nothing may run there.
  if (given.scripts === false) stage.begin();
  const mountPage = ({
    parts,
    messages = {},
  }: Pick<CaseGiven, "parts" | "messages">) =>
    mount({
      provider: stage.provider,
      parts,
      messages,
      scripts: given.scripts ?? true,
    });
  if (expect.mountFails !== undefined) {
    return checkRefusal(expect.mountFails, async () => mountPage(given));
  }
  const driver = await mountPage(given);
  const pages = [driver];
  try {
    if (given.beside !== undefined) pages.push(await mountPage(given.beside));
    /** The second page, or a failure where the case gives none. */
    const reachBeside = (): ScenarioDriver => {
      const beside = pages.at(1);
      if (beside === undefined) throw new Error("the case gives one page");
      return beside;
    };
    const settle = async (): Promise<void> => {
      await stage.answerAll();
      for (const page of pages) await page.settle();
    };
    await settle();
    if (given.width !== undefined) driver.resize(given.width);
    if (given.focus !== undefined) driver.focus(reach(driver, given.focus));
    await settle();
    if (given.scripts !== false) stage.begin();
    const saidBefore = pages.map((page) => page.readAnnouncements().length);
    const readSaid = (page: ScenarioDriver): readonly string[] =>
      page.readAnnouncements().slice(saidBefore[pages.indexOf(page)]);
    const check = (expected: CaseExpectation): readonly string[] => [
      ...listMismatches(driver, stage.read(), expected, readSaid(driver)),
      ...(expected.beside === undefined
        ? []
        : listMismatches(
            reachBeside(),
            {},
            expected.beside,
            readSaid(reachBeside()),
          ).map((mismatch) => `beside: ${mismatch}`)),
    ];
    const mismatches: string[] = [];
    for (const step of steps) {
      if ("check" in step) mismatches.push(...check(step.check));
      else {
        if ("beside" in step) act(reachBeside(), step.beside);
        else if (isPageStep(step)) act(driver, step);
        else await stage.perform(step);
        await settle();
      }
    }
    mismatches.push(...check(expect));
    if (mismatches.length > 0) throw new Error(mismatches.join("\n"));
  } finally {
    for (const page of pages.toReversed()) page.dispose();
  }
}
