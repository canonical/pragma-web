# Review instructions for Copilot

Review every pull request against this repository's own rules, not generic best practice. When a
suggestion would contradict them, leave it out.

## 1. The constitution comes first

[`CONSTITUTION.md`](../CONSTITUTION.md) holds thirteen principles. Code that violates one is a bug,
not a style choice. Read it before reviewing, and flag a violation by naming the principle. The ones
most often at stake in a review:

- **VI. No magic.** Behaviour must be predictable from the source and the documented contract of
  the tier's framework. Flag file-placement or naming conventions that change behaviour, heuristics,
  runtime transforms, and tools or plugins outside the tier's contract.
- **VII. Explicit conventions.** Conventions are documented and visible, never scanned or inferred.
- **VIII. DRY only for stable patterns.** Do not suggest extracting a shared abstraction before the
  pattern has three proven uses. Duplication that keeps structure explicit is intended.
- **IX. No premature optimisation.** Do not suggest memoisation, caching or other optimisations
  without a measured bottleneck.
- **XIII. Minimal tooling.** Every tool, dependency or build step must justify its inclusion; prefer
  removing a problem at its source over adding machinery that cleans it up.
- **II. Domain-driven design** and **III. Semantics first.** Exports are deliberate API decisions;
  names state intent, not appearance or tooling.
- **XII. Predictable execution.** Checks, tests and coverage gates stay deterministic; parity tests
  are constraints, not suggestions.

## 2. Then the code standards

The code standards are a knowledge graph, read through the `pragma` command-line tool. Install it
and look up the standards for what the pull request touches:

```bash
npm install -g @canonical/pragma-cli      # or: bunx @canonical/pragma-cli …
pragma standard categories                # the areas covered
pragma standard list --category react     # e.g. react, svelte, css, code, testing, ci
pragma standard lookup <name>             # one standard, with its do and don't examples
```

`pragma setup mcp` registers the same data as an MCP server for agents. When a change breaks a
standard, cite its id (for example `code.naming.function_verb` or `ci.workflow.no_inline_shell`).
Standards most often missed: function names start with a verb; every source file has a colocated
test; CI logic lives in scripts, not inline shell; shared CI actions take explicit required inputs
and never read the caller's files; CI files and display names follow the `ci.naming.*` standards.

## 3. Then the repository's conventions

[`AGENTS.md`](../AGENTS.md) and the files it points to (`.kb/`, the pull request template) state the
branch, title, commit and review conventions. Pull request titles follow Conventional Commits with a
required package scope and a third-person verb (`fix(react-ds-global): keeps focus …`).

## How to comment

- Lead with correctness: bugs, regressions, broken contracts, missing or wrong tests.
- Name the principle or the standard id behind a finding, so it can be checked.
- Keep style remarks to what the standards say; do not restate formatting that Biome enforces.
- No praise, no summaries of the diff.
