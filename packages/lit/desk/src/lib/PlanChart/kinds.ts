import type { TaskKind } from "./types.js";

/** A desk can add or relabel kinds without changing how task progress is computed. */
const defaultTaskKinds = {
  code: { label: "Code", symbol: "‹›", color: "light-dark(#1657a3,#99caff)" },
  infra: {
    label: "Infrastructure",
    symbol: "▦",
    color: "light-dark(#006568,#7bdadb)",
  },
  infrastructure: {
    label: "Infrastructure",
    symbol: "▦",
    color: "light-dark(#006568,#7bdadb)",
  },
  design: {
    label: "Design",
    symbol: "△",
    color: "light-dark(#753ba1,#d4adff)",
  },
  decision: {
    label: "Decision",
    symbol: "◇",
    color: "light-dark(#914603,#ffbf77)",
  },
  experiment: {
    label: "Experiment",
    symbol: "○",
    color: "light-dark(#a1255a,#ffadd0)",
  },
  "pull-request": {
    label: "Pull request",
    symbol: "↗",
    color: "light-dark(#256438,#96dfa7)",
  },
} as const satisfies Readonly<Record<string, TaskKind>>;

export default defaultTaskKinds;
