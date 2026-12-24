import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import {
	chmodSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const SCRIPT = resolve(import.meta.dirname, "detect-browser-suites.sh");
const WALKED_PATHS = ":(glob)packages/*/dataviews/**";

/** A stand-in for `bunx nx show projects …` that answers from the environment. */
const BUNX_STUB = `#!/bin/bash
case "$*" in
  *--affected*) echo "$STUB_AFFECTED" ;;
  *tag:playwright*) echo "ds-global" ;;
  *--withTarget*) echo "dataviews-react" ;;
esac
`;

let root: string;
let repository: string;
let stubs: string;

/** Runs git in the scratch repository and returns what it printed. */
function git(...args: string[]): string {
	const identity = ["-c", "user.name=test", "-c", "user.email=test@example.com"];
	const run = Bun.spawnSync(
		["git", ...identity, "-c", "commit.gpgsign=false", ...args],
		{ cwd: repository },
	);
	if (run.exitCode !== 0) throw new Error(run.stderr.toString());
	return run.stdout.toString().trim();
}

/** Commits one changed file on a new branch off the first commit. */
function branchWith(branch: string, file: string): void {
	git("checkout", "--quiet", "-b", branch, "base");
	writeFileSync(join(repository, file), "changed\n");
	git("commit", "--quiet", "--all", "--message", branch);
}

/** Runs the script on the checked-out branch with the given arguments. */
function run(
	affected: string,
	...args: string[]
): { exitCode: number; answers: string[] } {
	const output = join(root, "output");
	writeFileSync(output, "");
	const { exitCode } = Bun.spawnSync(["bash", SCRIPT, ...args], {
		cwd: repository,
		env: {
			PATH: `${stubs}:${process.env["PATH"]}`,
			GITHUB_OUTPUT: output,
			STUB_AFFECTED: affected,
		},
	});
	const answers = readFileSync(output, "utf8").trim();
	return { exitCode, answers: answers === "" ? [] : answers.split("\n") };
}

/** Runs the script on the checked-out branch and returns its two answers. */
function detect(base: string, affected: string): string[] {
	return run(affected, base, WALKED_PATHS).answers;
}

beforeAll(() => {
	root = mkdtempSync(join(tmpdir(), "detect-browser-suites-"));
	repository = join(root, "repository");
	stubs = join(root, "stubs");
	mkdirSync(join(repository, "packages/react/dataviews/src"), {
		recursive: true,
	});
	mkdirSync(join(repository, "packages/react/ds-global"), { recursive: true });
	mkdirSync(stubs);
	writeFileSync(join(stubs, "bunx"), BUNX_STUB);
	chmodSync(join(stubs, "bunx"), 0o755);
	writeFileSync(join(repository, "packages/react/dataviews/src/a.ts"), "\n");
	writeFileSync(join(repository, "packages/react/ds-global/a.ts"), "\n");
	git("init", "--quiet");
	git("add", ".");
	git("commit", "--quiet", "--message", "base");
	git("branch", "base");
});

afterAll(() => {
	rmSync(root, { recursive: true, force: true });
});

describe("detect-browser-suites", () => {
	it("leaves the walks out for a change outside the walked paths that affects a walked project", () => {
		branchWith("dependency", "packages/react/ds-global/a.ts");

		const answers = detect("base", "ds-global\ndataviews-react");

		expect(answers).toEqual(["required=true", "keyboard-walks=false"]);
	});

	it("asks for the walks for a change under the walked paths", () => {
		branchWith("walked", "packages/react/dataviews/src/a.ts");

		const answers = detect("base", "dataviews-react");

		expect(answers).toEqual(["required=false", "keyboard-walks=true"]);
	});

	it("leaves the walks out for a change under the walked paths that affects no walked project", () => {
		branchWith("unwalked", "packages/react/dataviews/src/a.ts");

		const answers = detect("base", "ds-global");

		expect(answers).toEqual(["required=true", "keyboard-walks=false"]);
	});

	it.each([
		["missing", []],
		["blank", [" \n "]],
	])("stops without an answer when the walked paths are %s", (kind, paths) => {
		branchWith(`paths-${kind}`, "packages/react/dataviews/src/a.ts");

		const { exitCode, answers } = run("dataviews-react", "base", ...paths);

		expect(exitCode).not.toBe(0);
		expect(answers).toEqual([]);
	});

	it("fails open on a base git cannot resolve", () => {
		const answers = detect("missing", "");

		expect(answers).toEqual(["required=true", "keyboard-walks=true"]);
	});
});
