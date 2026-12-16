import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  anatomyToTTL,
  parseAnatomyDocument,
  parseAnatomyYAML,
  STYLE_KEYS,
} from "@canonical/anatomy-dsl";

// The package grammar deliberately admits extensions. Keep the local subset closed
// so an unknown edge, state, slot or misspelt field never disappears silently.
function fields(value, names) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("Expected a mapping");
  for (const key of Object.keys(value))
    if (!names.includes(key)) throw Error("Unknown field " + key);
}
function name(value, pattern) {
  if (typeof value !== "string" || !pattern.test(value))
    throw Error("Invalid name " + String(value));
}
function node(part, slots, known) {
  fields(part, ["uri", "role", "styles", "edges"]);
  if ("role" in part === "uri" in part) throw Error("Specify a role or a URI");
  if ("uri" in part) {
    name(part.uri, /^apps\.component\.desk_[a-z_]+$/);
    if (!known.has(part.uri)) throw Error("Unresolved component " + part.uri);
  } else name(part.role, /^[a-z][a-z0-9 -]*$/);
  if (part.styles !== undefined) {
    fields(part.styles, Object.keys(STYLE_KEYS));
    for (const value of Object.values(part.styles)) name(value, /\S/);
  }
  if (part.edges === undefined) return;
  if (!Array.isArray(part.edges) || !part.edges.length)
    throw Error("Expected edges");
  for (const edge of part.edges) {
    fields(edge, ["node", "switch", "relation"]);
    fields(edge.relation, ["slotName", "cardinality"]);
    const { slotName, cardinality } = edge.relation;
    if (!["1", "0..1", "1..*", "0..*"].includes(cardinality))
      throw Error("Missing or invalid cardinality");
    if (slotName !== undefined) {
      name(slotName, /^[a-z][a-z0-9-]*$/);
      if (slots.has(slotName)) throw Error("Duplicate slot " + slotName);
      slots.add(slotName);
    }
    if ("node" in edge === "switch" in edge)
      throw Error("Expected exactly one edge target");
    if (edge.node) node(edge.node, slots, known);
    else {
      fields(edge.switch, ["on", "cases"]);
      if (
        edge.switch.on !== "override" ||
        !Array.isArray(edge.switch.cases) ||
        edge.switch.cases.length < 2
      )
        throw Error("Invalid override");
      for (const item of edge.switch.cases) {
        fields(item, ["uri"]);
        node(item, slots, known);
      }
    }
  }
}
const pkg = JSON.parse(readFileSync(resolve("package.json")));
export const components = Object.keys(pkg.exports)
  .filter((k) => /^\.\/[A-Z]/.test(k))
  .map((k) => k.slice(2));
const uri = (component) =>
  "apps.component.desk" +
  component.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
export function validate(component, text) {
  const raw = parseAnatomyDocument(text).toJS();
  fields(raw, ["node"]);
  if (raw.node?.uri !== uri(component))
    throw Error("Wrong root for " + component);
  node(raw.node, new Set(), new Set(components.map(uri)));
  const spec = parseAnatomyYAML(text);
  anatomyToTTL(spec);
  return spec.root;
}
export function readSpec(component) {
  return validate(
    component,
    readFileSync(
      resolve("src/lib", component, component + ".anatomy.yaml"),
      "utf8",
    ),
  );
}
if (process.argv[1] === resolve("check-anatomy.mjs")) {
  for (const component of components)
    console.log(readSpec(component).uri, "OK");
}
