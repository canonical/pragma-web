/**
 * The ontology of the test graph: its classes as the graph's TBox serves
 * them, with their superclass, subclasses, properties and things, and the
 * properties between them. Plain objects that graphql-js resolves field by
 * field, as the fixtures' things are.
 */

import {
  allClasses,
  bareNote,
  blankNote,
  button,
  defineThing,
  link,
  noteA,
  noteB,
  type TestClass,
  type TestThing,
  textColour,
} from "./fixtures.js";

const XSD_STRING = "http://www.w3.org/2001/XMLSchema#string";

export interface TestProperty {
  readonly uri: string;
  readonly label: string | null;
  readonly definition: string | null;
  readonly domain: TestOntologyClass | null;
  readonly range: string;
  readonly kind: "DATATYPE" | "OBJECT" | "ANNOTATION";
  readonly functional: boolean;
  readonly inverse: TestProperty | null;
  readonly namespace: string;
}

export interface TestOntologyClass {
  readonly __typename: "OntologyClass";
  readonly uri: string;
  readonly _meta: {
    readonly curie: string;
    readonly title: string;
    readonly label: string | null;
    readonly comment: string | null;
    readonly definition: string | null;
  };
  readonly isAbstract: boolean;
  readonly namespace: string;
  readonly instanceCount: number;
  readonly superclass: TestOntologyClass | null;
  readonly superclasses: readonly TestClass[];
  readonly subclasses: readonly TestOntologyClass[];
  readonly properties: readonly {
    readonly name: string;
    readonly property: TestProperty;
    readonly required: boolean;
    readonly singular: boolean;
    readonly inherited: boolean;
  }[];
  readonly instances: (args: {
    readonly first?: number | null;
    readonly after?: string | null;
    readonly last?: number | null;
    readonly before?: string | null;
  }) => unknown;
}

const byUri = new Map<string, TestOntologyClass>();
const parentOf = new Map<string, string>();
const thingsOf = new Map<string, readonly TestThing[]>();
const propertiesOf = new Map<string, TestOntologyClass["properties"]>();

/** A class of the TBox over one of the fixtures' classes. */
function defineOntologyClass(
  klass: TestClass,
  {
    comment = null,
    definition = null,
    isAbstract = false,
  }: {
    readonly comment?: string | null;
    readonly definition?: string | null;
    readonly isAbstract?: boolean;
  } = {},
): TestOntologyClass {
  const entry: TestOntologyClass = {
    __typename: "OntologyClass",
    uri: klass.uri,
    _meta: {
      curie: klass._meta.curie,
      title: klass._meta.title,
      label: klass._meta.title,
      comment,
      definition,
    },
    isAbstract,
    namespace: klass.uri.slice(0, klass.uri.lastIndexOf("/") + 1),
    get instanceCount() {
      return thingsOf.get(klass.uri)?.length ?? 0;
    },
    get superclass() {
      const parent = parentOf.get(klass.uri);
      return parent ? (byUri.get(parent) ?? null) : null;
    },
    superclasses: klass.superclasses,
    get subclasses() {
      return [...parentOf]
        .filter(([, parent]) => parent === klass.uri)
        .flatMap(([child]) => byUri.get(child) ?? []);
    },
    get properties() {
      return propertiesOf.get(klass.uri) ?? [];
    },
    // A cursor is the place of a thing in the class, from 1; a page forward
    // starts after one, a page back ends before one.
    instances: ({ first, after, last, before }) => {
      const all = thingsOf.get(klass.uri) ?? [];
      const end = before ? Number(before) - 1 : all.length;
      const start =
        last != null ? Math.max(0, end - last) : after ? Number(after) : 0;
      const page = all.slice(
        start,
        last != null ? end : start + (first ?? 100),
      );

      return {
        edges: page.map((node, index) => ({
          node,
          cursor: String(start + index + 1),
        })),
        pageInfo: {
          hasNextPage: start + page.length < all.length,
          hasPreviousPage: start > 0,
          startCursor: page.length > 0 ? String(start + 1) : null,
          endCursor: page.length > 0 ? String(start + page.length) : null,
        },
      };
    },
  };

  byUri.set(klass.uri, entry);
  return entry;
}

export const ontologyClasses = {
  block: defineOntologyClass(allClasses.block, {
    comment: "Anything a page is built from.",
    isAbstract: true,
  }),
  component: defineOntologyClass(allClasses.component, {
    comment: "A part of a page with a name.",
    definition: "A part of a page with a name.\n\nIt has an anatomy.",
  }),
  subcomponent: defineOntologyClass(allClasses.subcomponent),
  tier: defineOntologyClass(allClasses.tier),
  note: defineOntologyClass(allClasses.note),
  /** A class with no things. */
  stage: defineOntologyClass(allClasses.stage),
  /** A class with one thing, in no ontology's list. */
  token: defineOntologyClass(allClasses.token),
} as const;

parentOf.set(allClasses.component.uri, allClasses.block.uri);
parentOf.set(allClasses.subcomponent.uri, allClasses.block.uri);

/** More notes than one page of a list holds. */
export const manyNotes: readonly TestThing[] = Array.from(
  { length: 101 },
  (_, index) =>
    defineThing({
      local: `many-${String(index).padStart(3, "0")}`,
      type: allClasses.note,
      label: `Many ${index}`,
    }),
);

thingsOf.set(allClasses.component.uri, [link, button]);
thingsOf.set(allClasses.token.uri, [textColour]);
// The last note has a blank label, so a list falls back to its compact name.
thingsOf.set(allClasses.note.uri, [
  noteA,
  noteB,
  bareNote,
  ...manyNotes,
  blankNote,
]);

const property = (
  local: string,
  input: Omit<TestProperty, "uri" | "namespace" | "inverse" | "definition"> & {
    readonly definition?: string;
  },
): TestProperty => ({
  uri: `https://ds.canonical.com/${local}`,
  namespace: "https://ds.canonical.com/",
  inverse: null,
  definition: input.definition ?? null,
  ...input,
});

export const tierProperty = property("tier", {
  label: "tier",
  definition: "The tier a component belongs to.",
  domain: ontologyClasses.component,
  range: allClasses.tier.uri,
  kind: "OBJECT",
  functional: true,
});

export const anatomyProperty = property("anatomy", {
  label: null,
  domain: ontologyClasses.component,
  range: XSD_STRING,
  kind: "DATATYPE",
  functional: false,
});

propertiesOf.set(allClasses.component.uri, [
  {
    name: "tier",
    property: tierProperty,
    required: true,
    singular: true,
    inherited: false,
  },
  {
    name: "anatomies",
    property: anatomyProperty,
    required: false,
    singular: false,
    inherited: true,
  },
]);

/** Every ontology the test graph has loaded. */
export const ontologies = [
  {
    prefix: "ds",
    namespace: "https://ds.canonical.com/",
    label: "Design system",
    classes: [
      ontologyClasses.component,
      ontologyClasses.block,
      ontologyClasses.subcomponent,
      ontologyClasses.tier,
      ontologyClasses.stage,
    ],
    properties: [tierProperty, anatomyProperty],
  },
  {
    prefix: "ex",
    namespace: "https://example.com/",
    label: null,
    classes: [ontologyClasses.note],
    properties: [],
  },
];

const properties = new Map(
  [tierProperty, anatomyProperty].map((entry) => [entry.uri, entry]),
);

/** A class of the TBox by IRI or compact name, as the graph finds one. */
export const findOntologyClass = (uri: string): TestOntologyClass | null =>
  byUri.get(uri) ??
  [...byUri.values()].find(({ _meta }) => _meta.curie === uri) ??
  null;

/** A property of the TBox by IRI. */
export const findOntologyProperty = (uri: string): TestProperty | null =>
  properties.get(uri) ?? null;
