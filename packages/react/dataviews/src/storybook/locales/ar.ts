import type {
  Count,
  DataViewsMessages,
  PredicateOperand,
  PredicateOperator,
  RecordNoun,
  SortDirection,
  ViewCommand,
} from "@canonical/dataviews-core";

/** Arabic plural categories: zero, one, two, few, many and other. */
const PLURALS = new Intl.PluralRules("ar");

/** Arabic number formatting. */
const NUMBERS = new Intl.NumberFormat("ar");

/** A count as Arabic writes it. */
const count = (value: number): string => NUMBERS.format(value);

/** A name placed in a sentence, isolated from the text around it. */
const isolate = (name: string): string => `\u2068${name}\u2069`;

/** A reason without the full stops it came with. */
const trimClause = (reason: string): string =>
  reason.trim().replace(/\.+$/, "");

/** A status sentence, then its reason where it gives one. */
const withReason = (sentence: string, reason: string): string =>
  trimClause(reason) === ""
    ? `${sentence}.`
    : `${sentence}: ${isolate(trimClause(reason))}.`;

/** A noun made definite, as a demonstrative or "all" takes it. */
const makeDefinite = (words: string): string => `ال${words}`;

/** The forms Arabic counts "item" in, one per plural category. */
const ITEM_FORMS: Readonly<Record<Intl.LDMLPluralRule, string>> = {
  zero: "عنصر",
  one: "عنصر واحد",
  two: "عنصران",
  few: "عناصر",
  many: "عنصرًا",
  other: "عنصر",
};

/** What Arabic calls records nothing names. */
const ITEMS: RecordNoun = {
  singular: "عنصر",
  plural: "عناصر",
  gender: "masculine",
  counted: (value) => ITEM_FORMS[PLURALS.select(value)],
};

/**
 * A count of records as Arabic words it: the noun's own form alone for one
 * and two, which carries the number, and the number then the noun otherwise.
 */
const countRecords = (value: number, noun: RecordNoun = ITEMS): string => {
  const category = PLURALS.select(value);
  const counted = noun.counted?.(value);
  if (counted === undefined) {
    return `${count(value)} ${category === "few" ? noun.plural : noun.singular}`;
  }
  // A form of its own for one and two carries the number.
  return category === "one" || category === "two"
    ? counted
    : `${count(value)} ${counted}`;
};

/** A count of anything else, by its singular and its plural. */
const countThings = (value: number, singular: string, plural: string) =>
  `${count(value)} ${PLURALS.select(value) === "few" ? plural : singular}`;

/** A total as Arabic states it: exact, or "at least". */
const spellTotal = (counted: Exclude<Count, { readonly kind: "unknown" }>) =>
  `${counted.kind === "at-least" ? "على الأقل " : ""}${count(counted.value)}`;

/** An outcome's sentence, then the result count where one is known. */
const composeOutcome = (
  sentence: string,
  counted: Count,
  noun: RecordNoun | undefined,
): string =>
  counted.kind === "unknown"
    ? sentence
    : `${sentence} ${counted.kind === "at-least" ? "على الأقل " : ""}${countRecords(counted.value, noun)}.`;

const DIRECTIONS: Readonly<Record<SortDirection, string>> = {
  asc: "تصاعدي",
  desc: "تنازلي",
};

const NOT_DONE: Readonly<Record<ViewCommand, string>> = {
  open: "لم يُفتح",
  save: "لم يُحفظ",
  "save-as": "لم يُحفظ",
  rename: "لم تُغيَّر التسمية",
  remove: "لم يُحذف",
};

const PENDING: Readonly<Record<ViewCommand, string>> = {
  open: "جارٍ فتح العرض…",
  save: "جارٍ الحفظ…",
  "save-as": "جارٍ الحفظ…",
  rename: "جارٍ تغيير التسمية…",
  remove: "جارٍ الحذف…",
};

/** Each operator's Arabic words, as they read from its operands. */
type OperatorWords = Readonly<
  Record<PredicateOperator, (operands: readonly PredicateOperand[]) => string>
>;

const OPERATORS_SPOKEN: OperatorWords = {
  isAny: (operands) => (operands.length === 1 ? "يساوي" : "أحد القيم"),
  is: () => "يساوي",
  isNone: () => "ليس أيًّا من",
  isNot: () => "لا يساوي",
  contains: () => "يحتوي على",
  notContains: () => "لا يحتوي على",
  startsWith: () => "يبدأ بـ",
  endsWith: () => "ينتهي بـ",
  gte: () => "على الأقل",
  lte: () => "على الأكثر",
  isSet: (operands) => (operands.at(0) === false ? "بلا قيمة" : "له قيمة"),
};

/** What a chip shows for each operator: its symbol, or its Arabic words. */
const OPERATORS_SHOWN: OperatorWords = {
  ...OPERATORS_SPOKEN,
  isAny: () => ":",
  is: () => ":",
  isNone: () => "≠",
  isNot: () => "≠",
  gte: () => "≥",
  lte: () => "≤",
};

/**
 * Every DataViews message, in Arabic, each placed name isolated. Story-only,
 * and illustrative: no Arabic speaker has reviewed the wording yet.
 */
const ar: DataViewsMessages = {
  statusPending: "جارٍ التحميل…",
  statusFailed: ({ reason, noun = ITEMS }) =>
    withReason(`تعذّر تحميل هذه ${makeDefinite(noun.plural)}`, reason),
  statusRefused: (reason) => withReason("تعذّر اتباع هذا الرابط", reason),
  statusRefreshFailed: ({ reason, noun = ITEMS }) =>
    withReason(`تعذّر تحديث هذه ${makeDefinite(noun.plural)}`, reason),
  statusStale: ({ reason, noun = ITEMS }) =>
    withReason(
      `هذه ${makeDefinite(noun.plural)} لا تطابق الاستعلام الحالي`,
      reason,
    ),
  statusNoAccess: ({ noun = ITEMS }) =>
    `ليس لديك إذن برؤية هذه ${makeDefinite(noun.plural)}.`,
  statusNoResults: ({ noun = ITEMS }) =>
    `لا توجد ${noun.plural} تطابق هذا الاستعلام.`,
  statusNoData: "لا يوجد شيء هنا بعد.",

  selectAllRows: ({ noun = ITEMS }) =>
    `تحديد كل ${makeDefinite(noun.plural)} المعروضة`,
  selectRow: (name) => `تحديد ${isolate(name)}`,
  columnWidth: (pixels) => countThings(pixels, "بكسل", "بكسلات"),
  columnEndPlacement: (name) =>
    `انقر أو المس صف العناوين حيث يجب أن ينتهي العمود ${isolate(name)}. اضغط الحافة مجددًا أو Escape للإلغاء.`,

  cellNotApplicable: "غير منطبق",
  columnAppliesTo: ({ types }) => `ينطبق على ${types.map(isolate).join("، ")}`,

  sortPrecedence: ({ direction, position, total }) =>
    total === 1
      ? DIRECTIONS[direction]
      : `${DIRECTIONS[direction]}، ${count(position)} من ${count(total)}`,
  sortRefused: (reasons) =>
    reasons.length === 0
      ? "لم يتغيّر الترتيب."
      : `لم يتغيّر الترتيب: ${reasons.map(trimClause).map(isolate).join("؛ ")}.`,
  sortApplied: (terms) => `مرتّب حسب ${terms.join("؛ ثم ")}.`,
  sortDefaulted: (terms) => `مرتّب حسب ترتيب المصدر: ${terms.join("؛ ")}.`,
  sortAbsent: "غير مرتّب: لا يوثّق المصدر أي ترتيب.",

  columnOptions: (name) => `خيارات العمود ${isolate(name)}`,
  sortAscending: "ترتيب تصاعدي",
  sortDescending: "ترتيب تنازلي",
  removeFromSort: "إزالة من الترتيب",
  hideColumn: "إخفاء العمود",
  // Left and right are positions in the order: earlier and later.
  moveColumnLeft: "نقل العمود إلى الأمام",
  moveColumnRight: "نقل العمود إلى الخلف",

  tableSettings: "إعدادات الجدول",
  hideNamedColumn: (name) => `إخفاء ${isolate(name)}`,
  showNamedColumn: (name) => `إظهار ${isolate(name)}`,
  moveNamedColumnLeft: (name) => `نقل ${isolate(name)} إلى الأمام`,
  moveNamedColumnRight: (name) => `نقل ${isolate(name)} إلى الخلف`,
  columnAlwaysShown: (name) => `${isolate(name)} معروض دائمًا`,
  resetTableSettings: "إعادة ضبط إعدادات الجدول",
  columnsPending: "يمكن تغيير الأعمدة بعد تحميل العرض المرتبط.",

  columnHidden: (name) => `أُخفي ${isolate(name)}`,
  columnShown: ({ name, position, total }) =>
    `أُظهر ${isolate(name)}، الموضع ${count(position)} من ${count(total)}`,
  columnMoved: ({ name, position, total }) =>
    `نُقل ${isolate(name)} إلى الموضع ${count(position)} من ${count(total)}`,
  tableSettingsReset: "أُعيد ضبط إعدادات الجدول",

  sortPanel: "الترتيب",
  sortTerm: ({ name, direction }) =>
    `${isolate(name)}، ${DIRECTIONS[direction]}`,
  moveSortTermUp: "نقل لأعلى",
  moveSortTermDown: "نقل لأسفل",
  reverseSortTerm: "عكس",
  removeSortTerm: "إزالة",

  filters: "عوامل التصفية",
  moreFilters: "مزيد من عوامل التصفية",
  submitFilters: "تطبيق عوامل التصفية",
  filterFrom: (label) => `${isolate(label)} من`,
  filterTo: (label) => `${isolate(label)} إلى`,
  filterInUnit: ({ name, symbol }) => `${isolate(name)} (${symbol})`,
  filterLowest: (value) => `الأدنى: ${isolate(value)}`,
  filterHighest: (value) => `الأعلى: ${isolate(value)}`,
  clearFilter: (name) => `مسح ${isolate(name)}`,
  filterAlso: ({ phrase, values }) =>
    `${phrase} ${values.map(isolate).join("، ")}`,
  linkRefusals: "لم يُطبَّق من الرابط",
  clauseRefused: ({ name, reason }) =>
    `${isolate(name)}: ${isolate(trimClause(reason))}.`,
  grouping: "التجميع",
  matchAnyInstead: "مطابقة أيٍّ منها بدلًا من ذلك",
  matchNoneInstead: "مطابقة لا شيء منها بدلًا من ذلك",
  facetCount: spellTotal,
  filterMatch: (label) => `كيف يطابق ${isolate(label)}`,
  presenceAny: "الكل",
  presenceSet: "له قيمة",
  presenceUnset: "بلا قيمة",
  filterIncomplete: (retained) =>
    retained
      ? "أدخل قيمة لتغيير هذا القيد. القيد السابق ما زال مطبّقًا."
      : "أدخل قيمة لتطبيق هذا القيد.",
  filterRefused: ({ reasons, retained }) => {
    const refused = reasons
      .map((reason) => `${isolate(trimClause(reason))}.`)
      .join(" ");
    return retained ? `${refused} القيد السابق ما زال مطبّقًا.` : refused;
  },

  search: "بحث",
  submitSearch: "بحث",

  operatorShown: ({ operator, operands }) =>
    OPERATORS_SHOWN[operator](operands),
  operatorPhrase: ({ operator, operands, label }) => {
    const words = OPERATORS_SPOKEN[operator](operands);
    return label === undefined ? words : `${isolate(label)} ${words}`;
  },

  queryBar: ({ noun = ITEMS }) => `تصفية ${makeDefinite(noun.plural)}`,
  queryBarDescription:
    "اليمين واليسار للتنقل بين عوامل التصفية، Enter للتعديل، Backspace أو Delete للإزالة",
  queryBarPlaceholder: "ابحث أو صفِّ",
  appliedFilters: "عوامل التصفية المطبّقة",
  clearFiltersAndSearch: "مسح عوامل التصفية والبحث",
  queryCleared: ({ count: counted, noun }) =>
    composeOutcome("مُسحت عوامل التصفية والبحث.", counted, noun),
  queryClause: ({ phrase, values }) =>
    values.length === 0
      ? phrase
      : `${phrase} ${values.map(isolate).join("، ")}`,
  clauseBound: ({ label, bound }) =>
    `${bound === "lower" ? "الحد الأدنى" : "الحد الأعلى"} لـ${isolate(label)}`,
  rangeClause: ({ lower, upper }) => `${lower} و${upper}`,
  searchClause: (text) => `البحث عن ${isolate(text)}`,
  removeClause: (spoken) => `إزالة ${spoken}`,
  hiddenChips: (hidden) => `+${count(hidden)} أخرى`,
  loadingSuggestions: "جارٍ تحميل الاقتراحات",
  noSuggestions: "لا توجد نتائج مطابقة",
  clauseField: "الحقل",
  clauseOperator: (label) => `عامل ${isolate(label)}`,
  clauseValue: (label) => `قيمة ${isolate(label)}`,
  recordCount: ({ count: counted, noun }) =>
    `${counted.kind === "at-least" ? "على الأقل " : ""}${countRecords(counted.value, noun)}`,
  clauseAdded: ({ clause, count: counted, noun }) =>
    composeOutcome(`أُضيف ${clause}.`, counted, noun),
  clauseChanged: ({ clause, count: counted, noun }) =>
    composeOutcome(`تغيّر إلى ${clause}.`, counted, noun),
  filtersDisclosure: ({ applied }) =>
    applied === 0 ? "عوامل التصفية" : `عوامل التصفية (${count(applied)})`,
  queryContradiction: ({ label }) =>
    `لا يمكن أن تتحقق كل عوامل تصفية ${isolate(label)}: لا شيء يطابق.`,
  mergeClauses: ({ label }) => `دمج عوامل تصفية ${isolate(label)}`,
  clausesMerged: ({ label, count: counted, noun }) =>
    composeOutcome(`دُمجت عوامل تصفية ${isolate(label)}.`, counted, noun),
  clauseRemoved: ({ clause, count: counted, noun }) =>
    composeOutcome(`أُزيل ${clause}.`, counted, noun),
  readAsAtLeast: "قُرئ على أنه على الأقل",
  readAsAtMost: "قُرئ على أنه على الأكثر",
  valuePicked: (spoken) => `${spoken}. اضغط Enter مجددًا للتطبيق.`,
  multipleValuesHint: "Enter يضيف قيمة؛ Enter مجددًا يطبّقها",
  dateFormat: "تاريخ بصيغة YYYY-MM-DD",
  numberFormat: (units) =>
    units.length === 0 ? "رقم" : `رقم، بوحدة ${units.join(" أو ")}`,
  clauseInvalid: (reason) => `غير صالح: ${isolate(trimClause(reason))}`,
  decimalSeparator: "٫",

  filtersApplied: ({ applied }) => `${count(applied)} مطبّقة`,
  searchEntry: ({ noun = ITEMS }) => `البحث في ${makeDefinite(noun.plural)}`,
  searchEntryPlaceholder: "بحث",
  filterSheet: ({ noun = ITEMS }) => `تصفية ${makeDefinite(noun.plural)}`,
  closeFilters: "إغلاق عوامل التصفية",
  addFilter: "إضافة عامل تصفية",
  chooseField: "اختر حقلًا",
  chooseOperator: ({ label }) => `اختر عاملًا لـ${isolate(label)}`,
  chooseValue: ({ label }) => `اختر قيمة لـ${isolate(label)}`,
  addClause: "إضافة",
  goBack: "رجوع",
  clearAllFilters: "مسح الكل",
  filtersCleared: ({ count: counted, noun }) =>
    composeOutcome("مُسحت عوامل التصفية.", counted, noun),
  resultsUpdated: ({ count: counted, noun }) =>
    composeOutcome("حُدّثت النتائج.", counted, noun),
  showResults: ({ count: counted }) => {
    if (counted.kind === "unknown") return "عرض النتائج";
    if (counted.kind === "at-least") {
      return `عرض ${count(counted.value)}+ نتيجة`;
    }
    return `عرض ${countThings(counted.value, "نتيجة", "نتائج")}`;
  },
  filterStepChosen: ({ chosen, step }) => `اختير ${isolate(chosen)}. ${step}.`,

  appliedCount: ({ count: applied, condition }) =>
    condition === "exclusion"
      ? `لا شيء من ${count(applied)}`
      : `${count(applied)} مطبّقة`,
  allOptions: "الكل",
  searchOptions: ({ label }) => `البحث في خيارات ${isolate(label)}`,
  optionsNone: "لا توجد خيارات",
  optionsPending: "جارٍ تحميل الخيارات",
  optionExcluded: ({ value }) => `${isolate(value)}، مستبعد`,
  optionsShown: ({ count: shown }) => countThings(shown, "خيار", "خيارات"),
  submitQuickFilter: "تطبيق",

  pagination: "ترقيم الصفحات",
  rowsPerPage: ({ noun = ITEMS }) => `${makeDefinite(noun.plural)} في كل صفحة`,
  submitPageSize: "تطبيق حجم الصفحة",
  rowsShown: ({ first, shown, total: counted, noun = ITEMS }) => {
    const range =
      shown === 0 ? count(0) : `${count(first)}–${count(first + shown - 1)}`;
    if (counted.kind === "unknown") {
      return shown === 1
        ? `عرض ${noun.singular} ${count(first)}`
        : `عرض ${noun.plural} ${range}`;
    }
    return shown === 1
      ? `عرض ${noun.singular} ${count(first)} من ${spellTotal(counted)}`
      : `عرض ${noun.plural} ${range} من ${spellTotal(counted)}`;
  },
  page: "الصفحة",
  pageCount: (pages) => `من ${countThings(pages, "صفحة", "صفحات")}`,
  submitPage: "الانتقال إلى الصفحة",
  goToFirstPage: "الصفحة الأولى",
  goToPreviousPage: "الصفحة السابقة",
  goToNextPage: "الصفحة التالية",
  goToLastPage: "الصفحة الأخيرة",

  savedViews: "العروض المحفوظة",
  viewsUnscripted:
    "تحتاج العروض المحفوظة إلى JavaScript. ما زال رابط الاستعلام يعمل.",
  view: "العرض",
  viewNone: "لا يوجد عرض محفوظ",
  viewModified: "معدَّل",
  saveView: "حفظ",
  overwriteView: "استبدال",
  revertView: "استرجاع",
  discardViewChanges: "تجاهل التغييرات",
  saveViewAs: "حفظ باسم…",
  renameView: "إعادة التسمية…",
  deleteView: "حذف…",
  refreshViews: "إعادة المحاولة",
  saveAsForm: "حفظ كعرض جديد",
  submitSaveAs: "حفظ العرض",
  renameForm: (name) => `إعادة تسمية «${isolate(name)}»`,
  submitRename: "إعادة التسمية",
  viewName: "الاسم",
  cancel: "إلغاء",
  deleteForm: (name) => `حذف «${isolate(name)}»؟ لا يمكن التراجع عن ذلك.`,
  submitDelete: "حذف العرض",
  viewsPending: "جارٍ تحميل العروض المحفوظة…",
  viewsUnavailable: (reason) =>
    `العروض المحفوظة غير متاحة: ${isolate(trimClause(reason))}.`,
  viewsUnreadable: (views) =>
    `${countThings(views, "عرض محفوظ", "عروض محفوظة")} تتعذّر قراءتها.`,
  presentationUnsaved: (reason) =>
    `الترتيب لا يُحفظ: ${isolate(trimClause(reason))}.`,
  viewNameRefused: (reason) => `${isolate(trimClause(reason))}.`,
  viewPending: (command) => PENDING[command],
  viewOpened: (name) => `فُتح «${isolate(name)}».`,
  viewSaved: (name) => `حُفظ «${isolate(name)}».`,
  viewRenamed: (name) => `أُعيدت التسمية إلى «${isolate(name)}».`,
  viewDeleted: "حُذف العرض.",
  viewRefused: ({ name, reasons }) =>
    `لم يُفتح: يطلب «${isolate(name)}» ما لا تستطيع هذه المجموعة عرضه — ${reasons
      .map(trimClause)
      .map(isolate)
      .join("؛ ")}. لم يتغيّر الاستعلام.`,
  viewConflicted: ({ command, name }) =>
    command === "save-as"
      ? "لم يُحفظ: عرض آخر محفوظ بالهوية نفسها. حاول مجددًا."
      : `${NOT_DONE[command]}: عُدّل «${isolate(name)}» في مكان آخر.`,
  viewMissing: (command) => `${NOT_DONE[command]}: العرض لم يعد موجودًا.`,
  viewUnreadable: ({ command, reason }) =>
    `${NOT_DONE[command]}: تتعذّر قراءة العرض المحفوظ (${isolate(trimClause(reason))}).`,
  viewFailed: ({ command, reason }) =>
    `${NOT_DONE[command]}: ${isolate(trimClause(reason))}.`,

  actionBar: "إجراءات التحديد",
  rowsSelected: ({ count: rows, noun }) =>
    `تم تحديد ${countRecords(rows, noun)}`,
  clearSelection: ({ count: rows, noun }) =>
    `إلغاء تحديد ${countRecords(rows, noun)}`,

  chartPending: "جارٍ التحميل…",
  chartFailed: ({ reason }) => withReason("تعذّر تحميل هذا المخطط", reason),
  chartRefreshFailed: ({ reason }) =>
    withReason("تعذّر تحديث هذا المخطط", reason),
  facetCountsAbsent: "لم يُرجع المصدر أي عدد لهذا الحقل.",
  facetRangeAbsent: "لم يُرجع المصدر أي نطاق لهذا الحقل.",
  facetValuesNone: "لا يحمل أي سجل مطابق قيمة.",
  barChartSummary: (label) =>
    `${isolate(label)}: مخطط شريطي لعدد السجلات لكل قيمة`,
  rangeChartSummary: ({ label, min, max }) =>
    `${isolate(label)}: نطاق من ${count(min)} إلى ${count(max)}`,
  chartTable: (label) => `${isolate(label)}، في جدول`,
  chartValue: "القيمة",
  chartCount: "العدد",
  countUnknown: "غير معدود",
  chartLowest: "الأدنى",
  chartHighest: "الأعلى",

  renderer: "العرض بصفته",

  chartRenderer: "مخطط",
  tableRenderer: "جدول",

  eventsHidden: (events) =>
    events.kind === "unknown"
      ? "لم يُعرض المزيد بعد"
      : `${events.kind === "at-least" ? "على الأقل " : ""}${count(events.value)} مخفية`,
  showMoreEvents: (events) => `عرض ${count(events)} أخرى`,
  showAllEvents: "عرض الكل",
  eventsShown: ({ shown, total }) =>
    total.kind === "unknown"
      ? `عرض ${count(shown)} من الأحداث`
      : `عرض ${count(shown)} من ${total.kind === "at-least" ? "على الأقل " : ""}${count(total.value)} من الأحداث`,
};

/** The record, frozen: a story cannot change it for the next. */
export default Object.freeze(ar);
