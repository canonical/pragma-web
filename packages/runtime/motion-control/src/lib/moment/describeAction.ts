import { type ActionStep, SYMBOLS } from "../cast/index.js";

/**
 * Names an interaction for the strip under a clip: its kind, and what tells it from others of its kind.
 *
 * @param step - The interaction.
 * @returns The name, such as `Tap`, `Key · Enter` or `Slide · all the way to the end`; empty for a wait.
 */
export default function describeAction(step: ActionStep): string {
  if (step.do === "wait") return "";
  const name = SYMBOLS[step.do][0];
  if (step.do === "slide") {
    const depth = step.depth === "deep" ? "all the way" : "a little";
    return `${name} · ${depth} to the ${step.to === "end" ? "end" : "start"}`;
  }
  if (step.do === "key") return `${name} · ${step.k ?? ""}`;
  return name;
}
