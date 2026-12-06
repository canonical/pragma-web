/**
 * A small graph for the tests and stories: a few classes in a hierarchy and
 * things of each, every one answering the eight slots the way a provider
 * does, including the absent ones. Plain objects that graphql-js resolves
 * field by field; a field that takes arguments is a function of them.
 */

const DS = "https://ds.canonical.com/";
const EX = "https://example.com/";

export interface TestClass {
  readonly __typename: "OntologyClass";
  readonly uri: string;
  readonly _meta: { readonly curie: string; readonly title: string };
  readonly superclasses: readonly TestClass[];
}

export interface TestFact {
  readonly name: string;
  readonly value: string;
  readonly node: TestThing | null;
}

export interface TestThing {
  readonly __typename: "TestThing";
  readonly uri: string;
  readonly _meta: {
    readonly curie: string;
    readonly title: string;
    readonly type: TestClass;
    /** The thing's long text, which its article view draws. */
    readonly definition: string | null;
    readonly slots: {
      readonly label: string;
      readonly category: string;
      readonly description: string | null;
      readonly facts: (args: { readonly first: number }) => readonly TestFact[];
      readonly location: TestFact | null;
      readonly parent: TestFact | null;
      readonly status: TestFact | null;
      readonly version: TestFact | null;
    };
  };
}

function defineClass(
  uri: string,
  curie: string,
  parents: readonly TestClass[] = [],
): TestClass {
  return {
    __typename: "OntologyClass",
    uri,
    _meta: { curie, title: curie.split(":")[1] ?? curie },
    // The provider lists every ancestor, nearest first.
    superclasses: parents.flatMap((parent) => [parent, ...parent.superclasses]),
  };
}

export const classes = {
  block: defineClass(`${DS}UIBlock`, "ds:UIBlock"),
  tier: defineClass(`${DS}Tier`, "ds:Tier"),
  token: defineClass(`${DS}Token`, "ds:Token"),
  note: defineClass(`${EX}Note`, "ex:Note"),
  stage: defineClass(`${DS}DocumentationStage`, "ds:DocumentationStage"),
} as const;

const component = defineClass(`${DS}Component`, "ds:Component", [
  classes.block,
]);
const subcomponent = defineClass(`${DS}Subcomponent`, "ds:Subcomponent", [
  classes.block,
]);

export const allClasses = { ...classes, component, subcomponent } as const;

interface ThingInput {
  readonly local: string;
  readonly type: TestClass;
  readonly label: string;
  readonly category?: string;
  readonly description?: string;
  readonly definition?: string;
  readonly facts?: readonly TestFact[];
  readonly location?: TestFact;
  readonly parent?: () => TestFact;
  readonly status?: string | TestThing;
  readonly version?: string;
}

export function defineThing({
  local,
  type,
  label,
  category = type._meta.title,
  description,
  definition,
  facts = [],
  location,
  parent,
  status,
  version,
}: ThingInput): TestThing {
  const [prefix] = type._meta.curie.split(":");
  const namespace = prefix === "ex" ? EX : DS;

  return {
    __typename: "TestThing",
    uri: `${namespace}${local}`,
    _meta: {
      curie: `${prefix}:${local}`,
      title: label,
      type,
      definition: definition ?? null,
      slots: {
        label,
        category,
        description: description ?? null,
        facts: ({ first }) => facts.slice(0, first),
        location: location ?? null,
        // Read late, so two things can name each other.
        get parent() {
          return parent?.() ?? null;
        },
        status:
          typeof status === "object"
            ? { name: "documentationStage", value: status.uri, node: status }
            : status
              ? { name: "documentationStage", value: status, node: null }
              : null,
        version: version
          ? { name: "version", value: version, node: null }
          : null,
      },
    },
  };
}

const literal = (name: string, value: string): TestFact => ({
  name,
  value,
  node: null,
});
const pointer = (name: string, node: TestThing): TestFact => ({
  name,
  value: node.uri,
  node,
});

export const globalTier = defineThing({
  local: "global",
  type: classes.tier,
  label: "Global",
});

export const link = defineThing({
  local: "Link",
  type: component,
  label: "Link",
  description: "Takes the reader to another page.",
  definition:
    "Takes the reader to another page.\n\nIn running text, it reads as part of the sentence.",
});

export const button = defineThing({
  local: "Button",
  type: component,
  label: "Button",
  description:
    "Starts an action. To go to another page, use a [link](ds:Link); ds:Link in a sentence stays text.",
  // A definition that only repeats the description.
  definition:
    "Starts an action. To go to another page, use a [link](ds:Link); ds:Link in a sentence stays text.",
  location: pointer("tier", globalTier),
  status: "Documented",
  version: "1.4.0",
  facts: [
    pointer("tier", globalTier),
    literal("anatomy", "Label, icon"),
    literal("since", "0.12.0"),
    literal("owner", "Web team"),
  ],
});

/** A documentation stage: a thing a status can name. */
export const draftStage = defineThing({
  local: "draft",
  type: classes.stage,
  label: "Draft",
});

export const buttonIcon = defineThing({
  local: "ButtonIcon",
  type: subcomponent,
  label: "Button icon",
  description: "The icon drawn before a button's label.",
  location: pointer("tier", globalTier),
  parent: () => pointer("parentComponent", button),
  status: draftStage,
});

export const textColour = defineThing({
  local: "color.text",
  type: classes.token,
  label: "Text colour",
  facts: [literal("value", "#000000")],
});

/** A thing of a class no site has written anything for, with no optional slot. */
export const bareNote = defineThing({
  local: "bare",
  type: classes.note,
  label: "Bare note",
});

export const noteA: TestThing = defineThing({
  local: "a",
  type: classes.note,
  label: "Note A",
  parent: () => pointer("broader", noteB),
});

export const noteB: TestThing = defineThing({
  local: "b",
  type: classes.note,
  label: "Note B",
  parent: () => pointer("broader", noteA),
});

export const longNote = defineThing({
  local: "long",
  type: classes.note,
  label:
    "A note whose name runs on for far longer than any chip, row, card or page header was drawn to hold, so that it has to wrap",
  category: "Note",
  description:
    "Its description is long as well: it goes on past the width of a card, and past the width of a phone, so that the text has to wrap over several lines without pushing anything sideways.",
  status: "A status that is itself rather long",
  version: "12.0.0-alpha.20261206",
});

export const arabicNote = defineThing({
  local: "arabic",
  type: classes.note,
  label: "زر الإرسال",
  category: "مكوّن",
  description: "يبدأ إجراءً. للانتقال إلى صفحة أخرى استخدم [رابطًا](ds:Link).",
  status: "موثّق",
  version: "١٫٤٫٠",
  facts: [literal("الطبقة", "عامة")],
});

/** A thing that names itself as its parent, which no walk may loop on. */
export const selfNote: TestThing = defineThing({
  local: "self",
  type: classes.note,
  label: "Self note",
  parent: () => pointer("broader", selfNote),
});

/** A thing whose label has no text, named by its compact name instead. */
export const blankNote = defineThing({
  local: "blank",
  type: classes.note,
  label: "   ",
});

/** A thing whose IRI a link may carry percent-encoded. */
export const accentedNote = defineThing({
  local: "libellé",
  type: classes.note,
  label: "Libellé",
});

/** Every thing of the graph, by IRI. */
export const things: ReadonlyMap<string, TestThing> = new Map(
  [
    globalTier,
    link,
    button,
    buttonIcon,
    textColour,
    bareNote,
    noteA,
    noteB,
    longNote,
    arabicNote,
    accentedNote,
    draftStage,
    selfNote,
    blankNote,
  ].map((thing) => [thing.uri, thing]),
);
