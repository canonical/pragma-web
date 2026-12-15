import type { RequestStep } from "./types.js";

/** Only split at the first colon. A message may contain any number of further colons. */
export function readMessage(line: string): RequestStep {
  const separator = line.indexOf(":");
  if (separator < 0) return { kind: "note", label: line.trim() };
  const path = line.slice(0, separator).trim();
  const label = line.slice(separator + 1).trim();
  if (!label || !path) return { kind: "note", label: line.trim() };
  if (/^note$/i.test(path)) return { kind: "note", label };
  const match = path.match(/^(.+?)\s*(-->|->|→|⇢)\s*(.+)$/);
  if (!match) return { kind: "own", from: path, label };
  const [, from, arrow, to] = match;
  return {
    from: from.trim(),
    to: to.trim(),
    label,
    kind: arrow === "-->" || arrow === "⇢" ? "response" : "call",
  };
}

/** A short reference to a uniquely qualified layer resolves to that layer. */
export function arrange(
  steps: readonly RequestStep[],
  layers: readonly string[],
) {
  const names = [
    ...new Set(
      [...layers, ...steps.flatMap((step) => [step.from, step.to])].filter(
        (value): value is string => Boolean(value),
      ),
    ),
  ];
  const resolved = new Map<string, string>();
  for (const name of names) {
    const qualified = names.filter(
      (layer) => layer.startsWith(`${name} (`) && layer.endsWith(")"),
    );
    resolved.set(
      name,
      qualified.length === 1 && !layers.includes(name) ? qualified[0] : name,
    );
  }
  const lanes = [...new Set(resolved.values())];
  const messages = steps.map((step) => {
    const from = step.from ? resolved.get(step.from) : undefined;
    const to = step.to ? resolved.get(step.to) : undefined;
    const origin = from ? lanes.indexOf(from) : -1;
    const destination = to ? lanes.indexOf(to) : -1;
    const kind =
      step.kind === "note" || !from
        ? "note"
        : !to || from === to || step.kind === "own"
          ? "own"
          : step.kind === "response"
            ? "response"
            : "call";
    return { ...step, from, to, origin, destination, kind };
  });
  return { lanes, messages };
}

export type Sequence = ReturnType<typeof arrange>;
export type Message = Sequence["messages"][number];
