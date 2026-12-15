import type { DataViewsMessages } from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import { describe, expect, it } from "vitest";
import { MESSAGE_MARK, MESSAGE_SAMPLES } from "../../../testing/index.js";
import ar from "./ar.js";

/** Arabic numbers, as the record writes them. */
const NUMBERS = new Intl.NumberFormat("ar");

/** A count as the record writes it. */
const count = (value: number): string => NUMBERS.format(value);

/** The forms "machine" takes, one per Arabic plural category. */
const FORMS: Readonly<Record<Intl.LDMLPluralRule, string>> = {
  zero: "جهاز",
  one: "جهاز واحد",
  two: "جهازان",
  few: "أجهزة",
  many: "جهازًا",
  other: "جهاز",
};

const PLURALS = new Intl.PluralRules("ar");

/** "Machine", with its six forms. */
const MACHINE = {
  singular: "جهاز",
  plural: "أجهزة",
  gender: "masculine",
  counted: (value: number) => FORMS[PLURALS.select(value)],
} as const;

describe("ar", () => {
  it("records every message English does", () => {
    expect(Object.keys(ar).sort()).toEqual(
      Object.keys(resolveMessages()).sort(),
    );
  });

  it("counts by all six of Arabic's plural categories", () => {
    expect(
      [0, 1, 2, 3, 11, 100, 103].map((value) => PLURALS.select(value)),
    ).toEqual(["zero", "one", "two", "few", "many", "other", "few"]);
    expect(ar.clearSelection({ count: 0, noun: MACHINE })).toBe(
      `إلغاء تحديد ${count(0)} جهاز`,
    );
    // One and two carry the number in the noun's own form.
    expect(ar.clearSelection({ count: 1, noun: MACHINE })).toBe(
      "إلغاء تحديد جهاز واحد",
    );
    expect(ar.clearSelection({ count: 2, noun: MACHINE })).toBe(
      "إلغاء تحديد جهازان",
    );
    expect(ar.clearSelection({ count: 3, noun: MACHINE })).toBe(
      `إلغاء تحديد ${count(3)} أجهزة`,
    );
    expect(ar.clearSelection({ count: 11, noun: MACHINE })).toBe(
      `إلغاء تحديد ${count(11)} جهازًا`,
    );
    expect(ar.clearSelection({ count: 100, noun: MACHINE })).toBe(
      `إلغاء تحديد ${count(100)} جهاز`,
    );
  });

  it("words records nothing names as items", () => {
    expect(ar.rowsSelected({ count: 2 })).toBe("تم تحديد عنصران");
    expect(ar.statusNoResults({})).toBe("لا توجد عناصر تطابق هذا الاستعلام.");
    expect(ar.queryBar({ noun: MACHINE })).toBe("تصفية الأجهزة");
  });

  it("isolates every name it places", () => {
    expect(ar.selectRow("web-01")).toBe("تحديد \u2068web-01\u2069");
    expect(ar.columnAlwaysShown("Host")).toBe("\u2068Host\u2069 معروض دائمًا");
  });

  it("ends a status with a full stop, and a blank reason plainly", () => {
    expect(ar.statusFailed({ reason: "offline.", noun: MACHINE })).toBe(
      "تعذّر تحميل هذه الأجهزة: \u2068offline\u2069.",
    );
    expect(ar.statusFailed({ reason: " " })).toBe("تعذّر تحميل هذه العناصر.");
  });

  it("words every message with every sample, leaving no English", () => {
    for (const [key, samples] of Object.entries(MESSAGE_SAMPLES)) {
      const message = ar[key as keyof DataViewsMessages];
      const texts =
        samples === null
          ? [message as string]
          : samples.map((args) =>
              (message as (...args: readonly unknown[]) => string)(...args),
            );
      for (const text of texts) {
        // Each sample says something in Arabic, and no English: what Latin
        // letters remain are the names it placed and the keys it names.
        const spoken = text
          .replaceAll(MESSAGE_MARK, "")
          .replace(
            /\b(?:Enter|Backspace|Delete|Escape|JavaScript|YYYY-MM-DD)\b/g,
            "",
          );
        expect(spoken, key).not.toMatch(/[A-Za-z]/);
      }
    }
  });

  it("words each branch of its counts and outcomes", () => {
    const exact = { kind: "exact", value: 3 } as const;
    const atLeast = { kind: "at-least", value: 12 } as const;
    const unknown = { kind: "unknown" } as const;
    expect(ar.queryCleared({ count: unknown })).toBe(
      "مُسحت عوامل التصفية والبحث.",
    );
    expect(ar.queryCleared({ count: atLeast, noun: MACHINE })).toBe(
      `مُسحت عوامل التصفية والبحث. على الأقل ${count(12)} جهازًا.`,
    );
    expect(ar.recordCount({ count: atLeast })).toBe(
      `على الأقل ${count(12)} عنصرًا`,
    );
    expect(ar.recordCount({ count: exact, noun: MACHINE })).toBe(
      `${count(3)} أجهزة`,
    );
    expect(ar.showResults({ count: unknown })).toBe("عرض النتائج");
    expect(ar.showResults({ count: atLeast })).toBe(`عرض ${count(12)}+ نتيجة`);
    expect(ar.showResults({ count: exact })).toBe(`عرض ${count(3)} نتائج`);
    expect(ar.facetCount(atLeast)).toBe(`على الأقل ${count(12)}`);
    expect(ar.rowsShown({ first: 1, shown: 0, total: unknown })).toBe(
      `عرض عناصر ${count(0)}`,
    );
    expect(ar.rowsShown({ first: 2, shown: 1, total: unknown })).toBe(
      `عرض عنصر ${count(2)}`,
    );
    expect(ar.rowsShown({ first: 1, shown: 5, total: unknown })).toBe(
      `عرض عناصر ${count(1)}–${count(5)}`,
    );
    expect(ar.rowsShown({ first: 2, shown: 1, total: exact })).toBe(
      `عرض عنصر ${count(2)} من ${count(3)}`,
    );
    expect(
      ar.rowsShown({ first: 1, shown: 5, total: atLeast, noun: MACHINE }),
    ).toBe(`عرض أجهزة ${count(1)}–${count(5)} من على الأقل ${count(12)}`);
    expect(ar.rowsSelected({ count: 5, noun: MACHINE })).toBe(
      `تم تحديد ${count(5)} أجهزة`,
    );
    // A noun without forms of its own: its plural for a few, its singular otherwise.
    const plain = { singular: "خادم", plural: "خوادم" };
    expect(ar.clearSelection({ count: 4, noun: plain })).toBe(
      `إلغاء تحديد ${count(4)} خوادم`,
    );
    expect(ar.clearSelection({ count: 1, noun: plain })).toBe(
      `إلغاء تحديد ${count(1)} خادم`,
    );
    expect(ar.clearSelection({ count: 2, noun: plain })).toBe(
      `إلغاء تحديد ${count(2)} خادم`,
    );
    expect(ar.clearSelection({ count: 20, noun: plain })).toBe(
      `إلغاء تحديد ${count(20)} خادم`,
    );
    expect(ar.columnWidth(5)).toBe(`${count(5)} بكسلات`);
    expect(ar.columnWidth(20)).toBe(`${count(20)} بكسل`);
  });

  it("words each branch of its controls", () => {
    expect(ar.sortPrecedence({ direction: "asc", position: 1, total: 1 })).toBe(
      "تصاعدي",
    );
    expect(ar.sortRefused([])).toBe("لم يتغيّر الترتيب.");
    expect(ar.filterIncomplete(true)).toContain("القيد السابق");
    expect(ar.filterIncomplete(false)).not.toContain("القيد السابق");
    expect(ar.filterRefused({ reasons: ["x"], retained: true })).toContain(
      "القيد السابق",
    );
    expect(ar.filterRefused({ reasons: ["x"], retained: false })).toBe(
      "\u2068x\u2069.",
    );
    expect(ar.queryClause({ phrase: "الحالة", values: [] })).toBe("الحالة");
    expect(ar.numberFormat([])).toBe("رقم");
    expect(ar.numberFormat(["MiB", "GiB"])).toBe("رقم، بوحدة MiB أو GiB");
    expect(ar.filtersDisclosure({ applied: 0 })).toBe("عوامل التصفية");
    expect(ar.appliedCount({ count: 2, condition: "exclusion" })).toBe(
      `لا شيء من ${count(2)}`,
    );
    expect(ar.operatorPhrase({ operator: "isAny", operands: [] })).toBe(
      "أحد القيم",
    );
    expect(ar.operatorShown({ operator: "isSet", operands: [false] })).toBe(
      "بلا قيمة",
    );
    expect(
      (["isAny", "is", "isNone", "isNot", "gte", "lte"] as const).map(
        (operator) => ar.operatorShown({ operator, operands: [1] }),
      ),
    ).toEqual([":", ":", "≠", "≠", "≥", "≤"]);
    expect(ar.viewConflicted({ command: "save-as", name: "x" })).toContain(
      "حاول مجددًا",
    );
    expect(ar.chartFailed({ reason: "" })).toBe("تعذّر تحميل هذا المخطط.");
  });

  it("words a timeline's events", () => {
    expect(ar.eventsHidden({ kind: "unknown" })).toBe("لم يُعرض المزيد بعد");
    expect(ar.eventsHidden({ kind: "at-least", value: 4 })).toContain(
      "على الأقل ",
    );
    expect(ar.eventsHidden({ kind: "exact", value: 4 })).not.toContain(
      "على الأقل",
    );
    expect(ar.showMoreEvents(4)).toContain("عرض");
    expect(ar.showAllEvents).toBe("عرض الكل");
    expect(ar.eventsShown({ shown: 1, total: { kind: "unknown" } })).toContain(
      "عرض",
    );
    expect(
      ar.eventsShown({ shown: 1, total: { kind: "at-least", value: 4 } }),
    ).toContain("على الأقل ");
    expect(
      ar.eventsShown({ shown: 1, total: { kind: "exact", value: 4 } }),
    ).not.toContain("على الأقل");
  });
});
