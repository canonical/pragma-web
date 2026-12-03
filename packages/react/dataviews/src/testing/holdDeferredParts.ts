import { readPartRegistry } from "../lib/utils/index.js";
import type { DeferredPartsHold } from "./types.js";

/**
 * Hold every part loaded after hydration in its pre-load state until
 * `release` is called: the network boundary, made deterministic. Take it
 * before drawing: a part loaded before loads again. Without a hold, a part
 * loads as in production.
 *
 * @experimental Its shape may change.
 * @returns The hold; `release` lets every load through, loads every part
 * again, as from a warm cache, and settles once they have.
 * @note Impure: gates the page's shared registry of parts.
 */
export default function holdDeferredParts(): DeferredPartsHold {
  const registry = readPartRegistry();
  const opens: (() => void)[] = [];
  const gate = new Promise<void>((resolve) => {
    opens.push(resolve);
  });
  registry.gate = gate;
  for (const part of registry.parts) part.reset();
  return {
    release: async () => {
      if (registry.gate === gate) registry.gate = null;
      for (const open of opens) open();
      await Promise.all([...registry.parts].map((part) => part.load()));
    },
  };
}
