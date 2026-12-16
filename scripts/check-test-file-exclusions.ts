#!/usr/bin/env bun
/**
 * Test-file type-check guard
 *
 * Fails when any workspace package hides TypeScript test files from its
 * `tsconfig.json` check program or omits type-checking from its `check` script.
 *
 * Why this exists
 * ---------------
 * Test source is compiled by vitest's esbuild, which strips types without
 * checking them. The only reviewer of a test file's types is `check:ts`
 * (`tsc --noEmit` or `svelte-check`), running against each package's
 * `tsconfig.json`. A test file can fall out of that check in three ways:
 *
 * 1. Explicit test exclusions in `tsconfig.json` (`"exclude": ["src/**\/*.test.ts"]`)
 *    — even when a package currently has no test files.
 * 2. Directory exclusions or narrow `include` lists in `tsconfig.json` that
 *    omit actual `*.test(s).ts(x)` / `*.test-d.ts(x)` files on disk (for
 *    example excluding `"src/testing/**"` when tests live there, or including
 *    only a config file while `src/*.tests.ts` exists).
 * 3. A package with a `tsconfig.json` and TypeScript files (or a `check:ts`
 *    script) whose `check` script never invokes `check:ts`, `tsc`, or
 *    `svelte-check`.
 *
 * In all three cases CI goes green precisely *because* the files are unchecked.
 *
 * What it deliberately does NOT do
 * --------------------------------
 * - It does not read the BUILD configs. `tsconfig.build.json` is allowed to
 *   exclude tests — those files must not ship in `dist`. That exclusion is the
 *   build's business, is read by `tsc -p tsconfig.build.json`, and does not
 *   hide a check failure, so it is not this guard's concern.
 * - It does not run `tsc` or read `node_modules` / `bun.lock`; it is a pure
 *   function of the repository tree and manifests, so it needs no install.
 * - It ignores generated/template/fixture trees (`node_modules`, `dist`,
 *   `build`, `.svelte-kit`, `templates`, `fixtures`, `__fixtures__`).
 *
 * Usage:
 *   bun scripts/check-test-file-exclusions.ts            # check the repo, exit 1 on violations
 *   bun scripts/check-test-file-exclusions.ts --help
 */

import { readFile } from "node:fs/promises";
import { join, posix, resolve } from "node:path";

// -------------------------------------------------------------------
// Types
// -------------------------------------------------------------------

/** A workspace package's type-checking configuration and TypeScript test files. */
export interface TypecheckPackage {
	/** Repo-relative package directory (POSIX separators). */
	dir: string;
	/** Repo-relative path to `tsconfig.json` (or `package.json` when absent). */
	file: string;
	name: string;
	/** Whether the package carries a `tsconfig.json`. */
	hasTsconfig: boolean;
	/** The `tsconfig.json` `include` array, undefined when omitted. */
	include?: string[];
	/** The `tsconfig.json` `files` array, undefined when omitted. */
	files?: string[];
	/** The `tsconfig.json` `exclude` array, empty when absent. */
	exclude: string[];
	/** Package-relative POSIX paths of TypeScript test files on disk. */
	testFiles: string[];
	/** Whether the package contains any non-skipped `.ts`/`.tsx` files on disk. */
	hasTypeScriptFiles: boolean;
	/** The `package.json` `scripts.check` string, empty when absent. */
	checkScript: string;
	/** Whether `package.json` defines a `check:ts` script. */
	hasCheckTs: boolean;
}

/** A workspace package whose TypeScript test files are not type-checked in CI. */
export interface TestExclusionViolation {
	file: string;
	name: string;
	/** Explicit test-file glob patterns found in `tsconfig.json` `exclude`. */
	patterns: string[];
	/** TypeScript test files on disk not covered by `tsconfig.json`. */
	hiddenTests: string[];
	/** True when `scripts.check` does not invoke type-checking. */
	checkOmitsTs: boolean;
}

/** One justified exception to the guard. */
export interface AllowlistEntry {
	/** Why this package cannot have its test files in its check program. */
	reason: string;
	/** The package name, as in its `package.json`. */
	name: string;
	/** The exact set of explicit `exclude` patterns the reason covers. */
	patterns?: string[];
	/** The exact set of hidden test file paths the reason covers. */
	hiddenTests?: string[];
	/** Whether the reason covers omitting type-checking from `scripts.check`. */
	checkOmitsTs?: boolean;
}

/**
 * Matches a tsconfig `exclude` entry whose last path segment names test
 * files: `src/**\/*.test.ts`, `**\/*.tests.tsx`, `*.test.{ts,tsx}`,
 * `**\/*.test.*`, `**\/*.test-d.ts`, or a literal `src/lib/a.test.ts`.
 */
const TEST_EXCLUDE = /\.(?:tests?|test-d)\.[^/]*$/;

/** Matches a TypeScript test file path on disk. */
const TEST_FILE = /\.(?:tests?|test-d)\.tsx?$/;

/** Matches a `scripts.check` command that runs TypeScript checking. */
const RUNS_TS = /\b(?:check:ts|tsc|svelte-check)\b/;

/** Directory segments skipped when scanning a package for TypeScript files. */
const SKIP_SEGMENTS = new Set([
	"node_modules",
	"dist",
	"build",
	".svelte-kit",
	".nx",
	"storybook-static",
	"templates",
	"fixtures",
	"__fixtures__",
]);

/**
 * The allowlist. Each entry leads with the REASON a package may legitimately
 * omit test files or type-checking, so the entry still explains itself after
 * the package is renamed or absorbed. Empty at the time this guard lands.
 */
export const ALLOWLIST: readonly AllowlistEntry[] = [];

// -------------------------------------------------------------------
// Pure core
// -------------------------------------------------------------------

function isTestExclude(entry: string): boolean {
	return TEST_EXCLUDE.test(entry);
}

function isSkippedPath(relPath: string): boolean {
	return relPath.split("/").some((segment) => SKIP_SEGMENTS.has(segment));
}

/**
 * Resolve a tsconfig pattern against the package directory so patterns like
 * `./src/**\/*.ts` or `../pkg-name/src/**\/*.ts` normalize to package-relative
 * POSIX paths.
 */
function normalizePattern(pkgDir: string, pattern: string): string {
	const cleanDir = pkgDir.replace(/\/$/, "");
	const cleanPat = pattern.replace(/\\/g, "/").replace(/\/$/, "");
	if (cleanDir.length > 0) {
		const joined = posix.normalize(`${cleanDir}/${cleanPat}`);
		if (joined === cleanDir) return ".";
		if (joined.startsWith(`${cleanDir}/`)) {
			return joined.slice(cleanDir.length + 1);
		}
	}
	return cleanPat.replace(/^\.\//, "");
}

/**
 * Approximate TypeScript's `include` / `exclude` pattern matching for a
 * package-relative POSIX file path. Bare directory names (no glob wildcards)
 * match the path itself and everything beneath it.
 */
export function matchesTsPattern(
	relFile: string,
	rawPattern: string,
	pkgDir = "",
): boolean {
	const pat = normalizePattern(pkgDir, rawPattern);
	if (pat === "." || pat === "**" || pat === "**/*") return true;
	if (!/[*?{[\]]/.test(pat)) {
		return relFile === pat || relFile.startsWith(`${pat}/`);
	}
	return new Bun.Glob(pat).match(relFile);
}

function sameSet(
	actual: readonly string[],
	expected: readonly string[] = [],
): boolean {
	return (
		actual.length === expected.length &&
		expected.every((item) => actual.includes(item))
	);
}

/**
 * Pure core: given each package's manifest, tsconfig, and test file list,
 * return every package whose test files are not type-checked in CI.
 */
export function findTestExclusions(
	packages: readonly TypecheckPackage[],
	allowlist: readonly AllowlistEntry[] = ALLOWLIST,
): TestExclusionViolation[] {
	const violations: TestExclusionViolation[] = [];
	for (const pkg of packages) {
		const patterns = pkg.hasTsconfig ? pkg.exclude.filter(isTestExclude) : [];

		const hiddenTests: string[] = [];
		for (const testFile of [...pkg.testFiles].sort()) {
			if (!pkg.hasTsconfig) {
				hiddenTests.push(testFile);
				continue;
			}
			const inFiles =
				pkg.files?.some((f) => normalizePattern(pkg.dir, f) === testFile) ??
				false;
			if (inFiles) continue;
			const included =
				pkg.include === undefined && pkg.files === undefined
					? true
					: (pkg.include?.some((p) =>
							matchesTsPattern(testFile, p, pkg.dir),
						) ?? false);
			const excluded = pkg.exclude.some((p) =>
				matchesTsPattern(testFile, p, pkg.dir),
			);
			if (!included || excluded) {
				hiddenTests.push(testFile);
			}
		}

		const checkOmitsTs =
			pkg.hasTsconfig &&
			(pkg.hasCheckTs || pkg.hasTypeScriptFiles) &&
			!RUNS_TS.test(pkg.checkScript);

		if (patterns.length === 0 && hiddenTests.length === 0 && !checkOmitsTs) {
			continue;
		}

		// An allowlist entry must match the EXACT violation shape so it cannot
		// quietly absorb a new exclusion, a new hidden test, or a dropped check.
		const allowed = allowlist.some(
			(entry) =>
				entry.name === pkg.name &&
				sameSet(patterns, entry.patterns) &&
				sameSet(hiddenTests, entry.hiddenTests) &&
				Boolean(entry.checkOmitsTs) === checkOmitsTs,
		);
		if (allowed) continue;

		violations.push({
			file: pkg.file,
			name: pkg.name,
			patterns,
			hiddenTests,
			checkOmitsTs,
		});
	}
	return violations;
}

// -------------------------------------------------------------------
// Filesystem loader
// -------------------------------------------------------------------

function readStringArray(value: unknown): string[] | undefined {
	if (!Array.isArray(value)) return undefined;
	return value.filter((item): item is string => typeof item === "string");
}

/**
 * Read every workspace package's `package.json`, `tsconfig.json`, and
 * TypeScript test files, driven by the root `package.json` `workspaces` globs.
 */
export async function loadTypecheckPackages(
	rootDir: string,
): Promise<TypecheckPackage[]> {
	const rootManifest = JSON.parse(
		await readFile(join(rootDir, "package.json"), "utf8"),
	);
	const globs: string[] = Array.isArray(rootManifest.workspaces)
		? rootManifest.workspaces
		: (rootManifest.workspaces?.packages ?? []);
	if (globs.length === 0) {
		throw new Error(
			`No workspace globs found in ${join(rootDir, "package.json")}.`,
		);
	}

	const manifestFiles = new Set<string>();
	for (const pattern of globs) {
		const glob = new Bun.Glob(`${pattern}/package.json`);
		for await (const match of glob.scan({ cwd: rootDir })) {
			if (match.includes("node_modules")) continue;
			manifestFiles.add(match.replace(/\\/g, "/"));
		}
	}

	const packages: TypecheckPackage[] = [];
	for (const manifestFile of [...manifestFiles].sort()) {
		const manifest = JSON.parse(
			await readFile(join(rootDir, manifestFile), "utf8"),
		);
		if (!manifest.name) continue;

		const dir = manifestFile.slice(0, -"/package.json".length);
		const pkgDir = join(rootDir, dir);

		const testFiles: string[] = [];
		let hasTypeScriptFiles = false;
		for await (const rel of new Bun.Glob("**/*.{ts,tsx}").scan({
			cwd: pkgDir,
		})) {
			const normalized = rel.replace(/\\/g, "/");
			if (isSkippedPath(normalized)) continue;
			hasTypeScriptFiles = true;
			if (TEST_FILE.test(normalized)) {
				testFiles.push(normalized);
			}
		}
		testFiles.sort();

		const tsconfigFile = `${dir}/tsconfig.json`;
		const tsconfigPath = join(rootDir, tsconfigFile);
		const hasTsconfig = await Bun.file(tsconfigPath).exists();

		// Packages with neither a tsconfig.json nor TypeScript test files (for
		// example pure CSS, icon asset, or shell-only packages) are out of scope.
		if (!hasTsconfig && testFiles.length === 0) continue;

		let include: string[] | undefined;
		let files: string[] | undefined;
		let exclude: string[] = [];
		if (hasTsconfig) {
			// tsconfig.json is JSONC: comments and trailing commas are legal.
			// Invalid JSONC throws here rather than being silently skipped.
			const tsconfig = Bun.JSONC.parse(
				await readFile(tsconfigPath, "utf8"),
			) as {
				include?: unknown;
				files?: unknown;
				exclude?: unknown;
			};
			include = readStringArray(tsconfig.include);
			files = readStringArray(tsconfig.files);
			exclude = readStringArray(tsconfig.exclude) ?? [];
		}

		const scripts = (manifest.scripts ?? {}) as Record<string, unknown>;
		const checkScript = typeof scripts.check === "string" ? scripts.check : "";
		const hasCheckTs = typeof scripts["check:ts"] === "string";

		packages.push({
			dir,
			file: hasTsconfig ? tsconfigFile : manifestFile,
			name: manifest.name,
			hasTsconfig,
			include,
			files,
			exclude,
			testFiles,
			hasTypeScriptFiles,
			checkScript,
			hasCheckTs,
		});
	}
	return packages;
}

// -------------------------------------------------------------------
// Reporting
// -------------------------------------------------------------------

/** Human-readable report. */
export function formatViolations(
	violations: TestExclusionViolation[],
): string {
	const lines: string[] = [];
	const one = violations.length === 1;
	lines.push(
		`✗ ${violations.length} workspace package${one ? "" : "s"} ` +
			`leave${one ? "s" : ""} TypeScript test files unchecked.`,
	);
	lines.push("");
	for (const v of violations) {
		lines.push(`  ${v.file} (${v.name})`);
		if (v.patterns.length > 0) {
			lines.push(
				`    - "exclude" names test patterns: ${v.patterns.join(", ")}`,
			);
			lines.push(
				"      Remove test exclusions from tsconfig.json. Put them in",
			);
			lines.push(
				"      tsconfig.build.json instead to keep tests out of dist/.",
			);
		}
		if (v.hiddenTests.length > 0) {
			const preview = v.hiddenTests.slice(0, 5).join(", ");
			const extra =
				v.hiddenTests.length > 5
					? ` (+${v.hiddenTests.length - 5} more)`
					: "";
			lines.push(
				`    - ${v.hiddenTests.length} test file${v.hiddenTests.length === 1 ? "" : "s"} outside tsconfig.json: ${preview}${extra}`,
			);
			lines.push(
				"      Ensure tsconfig.json includes every test file and does not exclude its directory.",
			);
		}
		if (v.checkOmitsTs) {
			lines.push(
				'    - package.json "check" script does not run type-checking (check:ts / tsc / svelte-check).',
			);
			lines.push(
				'      Wire "bun run check:ts" into "scripts.check" so CI runs tsc --noEmit.',
			);
		}
		lines.push("");
	}
	lines.push("If an exception is genuinely required, add an entry to");
	lines.push("scripts/check-test-file-exclusions.ts ALLOWLIST that states the");
	lines.push("reason and names the exact violation it covers.");
	return lines.join("\n");
}

// -------------------------------------------------------------------
// CLI
// -------------------------------------------------------------------

async function findRepoRoot(start: string): Promise<string> {
	let dir = start;
	for (;;) {
		try {
			const manifest = JSON.parse(
				await readFile(join(dir, "package.json"), "utf8"),
			);
			if (manifest.workspaces) return dir;
		} catch {
			// keep walking
		}
		const parent = resolve(dir, "..");
		if (parent === dir) {
			throw new Error(`No workspace root found above ${start}`);
		}
		dir = parent;
	}
}

async function main(): Promise<number> {
	if (process.argv.includes("--help") || process.argv.includes("-h")) {
		console.log(
			[
				"Usage: bun scripts/check-test-file-exclusions.ts",
				"",
				"Fails when a workspace package hides TypeScript test files from its",
				"tsconfig.json check program (via exclude patterns, directory excludes,",
				"or narrow include lists) or omits type-checking from scripts.check.",
				"Build configs (tsconfig.build.json) are not read.",
				"",
				"Exit codes: 0 = every package type-checks its test files, 1 = at",
				"least one package has unchecked test files or unwired check:ts.",
			].join("\n"),
		);
		return 0;
	}

	const rootDir = await findRepoRoot(resolve(import.meta.dir, ".."));
	const packages = await loadTypecheckPackages(rootDir);
	const violations = findTestExclusions(packages);

	if (violations.length === 0) {
		console.log(
			`✓ ${packages.length} type-checked workspace packages: every test file is in the check program.`,
		);
		return 0;
	}

	console.error(formatViolations(violations));
	return 1;
}

// Only run the CLI when invoked directly, so the test can import the module.
if (import.meta.main) {
	process.exit(await main());
}
