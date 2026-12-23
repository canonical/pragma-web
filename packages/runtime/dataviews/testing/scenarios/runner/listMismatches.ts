import type {
  CaseControl,
  CaseExpectation,
  StageReading,
} from "../cases/index.js";
import type { ScenarioDriver } from "../types.js";
import findControl from "./findControl.js";
import isInState from "./isInState.js";
import listControls from "./listControls.js";
import readPlainText from "./readPlainText.js";

/** What was wanted beside what is there, or nothing where they agree. */
const compare = (
  subject: string,
  wanted: unknown,
  found: unknown,
): readonly string[] => {
  const [expected, actual] = [JSON.stringify(wanted), JSON.stringify(found)];
  return expected === actual
    ? []
    : [`${subject}: wanted ${expected}, found ${actual}`];
};

/** The focused control as a case names one, or null. */
const readFocused = (driver: ScenarioDriver): CaseControl | null => {
  const at = driver.readFocus();
  return at === null
    ? null
    : [at.role, at.name === null ? null : readPlainText(at.name)];
};

/** The names of the columns a table shows, in order. */
const listColumns = (
  driver: ScenarioDriver,
  table: string,
): readonly string[] =>
  driver
    .list("columnheader")
    .flatMap((header) =>
      isInState(header, "in", table) &&
      header.name !== null &&
      header.name !== ""
        ? [readPlainText(header.name)]
        : [],
    );

/** What a case expects of the page and does not find. */
const listPageMismatches = (
  driver: ScenarioDriver,
  expected: CaseExpectation,
  said: readonly string[],
): readonly string[] => {
  const { controls = [], absent = [], shown = [], hidden = [] } = expected;
  const { counts = [], columns = {}, saidOnce = [] } = expected;
  const text = readPlainText(driver.readText());
  const words = said.map(readPlainText);
  const spoken = words.join(" ");
  return [
    ...controls.flatMap((control) =>
      findControl(driver, control) === undefined
        ? [
            `missing ${JSON.stringify(control)}; there: ${JSON.stringify(driver.list(control[0]))}`,
          ]
        : [],
    ),
    ...absent.flatMap((control) =>
      findControl(driver, control) === undefined
        ? []
        : [`still there: ${JSON.stringify(control)}`],
    ),
    ...counts.flatMap(([control, count]) =>
      compare(
        `how many ${JSON.stringify(control)}`,
        count,
        listControls(driver, control).length,
      ),
    ),
    ...(expected.focus === undefined
      ? []
      : compare("focus", expected.focus, readFocused(driver))),
    ...(expected.rows === undefined
      ? []
      : compare("rows", expected.rows, driver.list("rowheader").length)),
    ...Object.entries(columns).flatMap(([table, names]) =>
      compare(`columns of ${table}`, names, listColumns(driver, table)),
    ),
    ...shown.flatMap((part) =>
      text.includes(part) ? [] : [`not shown: ${part}; shown: ${text}`],
    ),
    ...hidden.flatMap((part) =>
      text.includes(part) ? [`shown: ${part}`] : [],
    ),
    ...(expected.said === undefined
      ? []
      : compare("said", expected.said, words)),
    ...saidOnce.flatMap((part) =>
      compare(
        `times "${part}" is in "${spoken}"`,
        1,
        spoken.split(part).length - 1,
      ),
    ),
  ];
};

/** List what a case expects and does not find, in words a failure shows. */
export default function listMismatches(
  driver: ScenarioDriver,
  reading: Partial<StageReading>,
  expected: CaseExpectation,
  said: readonly string[],
): readonly string[] {
  return [
    ...Object.entries(reading).flatMap(([name, found]) => {
      const wanted = Reflect.get(expected, name);
      return wanted === undefined
        ? []
        : compare(name, name === "filter" ? wanted.toSorted() : wanted, found);
    }),
    ...listPageMismatches(driver, expected, said),
  ];
}
