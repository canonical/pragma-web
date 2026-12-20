import type { AnatomyPart } from "./types.js";

type Raw = Record<string, unknown>;
const record = (value: unknown): value is Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function part(node: Raw, relation: Raw = {}): AnatomyPart {
  if (typeof node.uri !== "string" && typeof node.role !== "string")
    throw Error("A node needs a role or a URI");
  const uri = typeof node.uri === "string" ? node.uri : "";
  return {
    label: uri
      ? (uri.split(/[.:/]/).at(-1) ?? uri).replaceAll("_", " ")
      : String(node.role),
    kind: uri ? "component" : "node",
    cardinality: relation.cardinality as string | undefined,
    slot: relation.slotName as string | undefined,
    styles: record(node.styles) ? node.styles : {},
    parts: (Array.isArray(node.edges) ? node.edges : []).map((edge: Raw) => {
      const next = record(edge.relation) ? edge.relation : {};
      if (record(edge.node)) return part(edge.node, next);
      if (!record(edge.switch) || !Array.isArray(edge.switch.cases))
        throw Error("An edge needs a node or a switch");
      return {
        label: "one of",
        kind: "switch",
        cardinality: next.cardinality as string | undefined,
        slot: next.slotName as string | undefined,
        styles: { on: String(edge.switch.on ?? "") },
        parts: edge.switch.cases.map((item: Raw) => part(item)),
      };
    }),
  };
}

/** Turn a parsed document ({ node: … }) or a bare root node into the drawing's tree. */
export function read(document: unknown): AnatomyPart {
  if (!record(document)) throw Error("Expected an anatomy document");
  return part(record(document.node) ? document.node : document);
}

/** JSON is parsed at once. YAML waits for its parser, which loads on first use. */
export async function parse(text: string): Promise<AnatomyPart> {
  if (/^\s*[{[]/.test(text)) return read(JSON.parse(text));
  const { parse: yaml } = await import("yaml");
  return read(yaml(text));
}
