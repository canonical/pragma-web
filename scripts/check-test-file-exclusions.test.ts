import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
	ALLOWLIST,
	findTestExclusions,
	loadTypecheckPackages,
	matchesTsPattern,
	type TypecheckPackage,
} from "./check-test-file-exclusions";

function pkg(
	name: string,
	overrides: Partial<TypecheckPackage> = {},
): TypecheckPackage {
	const dir = `packages/${name}`;
	return {
		dir,
		file: `${dir}/tsconfig.json`,
		name,
		hasTsconfig: true,
		include: ["src/**/*.ts", "src/**/*.tsx"],
		exclude: [],
		testFiles: [],
		hasTypeScriptFiles: true,
		checkScript: "bun run check:biome && bun run check:ts",
		hasCheckTs: true,
		...overrides,
	};
}

describe("explicit test exclusions in tsconfig.json", () => {
	const workspace = [
		pkg("@canonical/ds-utils", {
			exclude: ["src/**/*.test.ts"],
			testFiles: ["src/a.test.ts"],
		}),
		pkg("@canonical/react-ssr", {
			exclude: ["src/**/*.tests.ts"],
			testFiles: ["src/a.tests.ts"],
		}),
		pkg("@canonical/clean", { testFiles: ["src/a.test.ts"] }),
	];

	test("a tsconfig excluding *.test.ts or *.tests.ts is reported", () => {
		const violations = findTestExclusions(workspace);
		expect(violations).toHaveLength(2);
		expect(violations.map((v) => v.name)).toEqual([
			"@canonical/ds-utils",
			"@canonical/react-ssr",
		]);
		expect(violations[0]).toEqual({
			file: "packages/@canonical/ds-utils/tsconfig.json",
			name: "@canonical/ds-utils",
			patterns: ["src/**/*.test.ts"],
			hiddenTests: ["src/a.test.ts"],
			checkOmitsTs: false,
		});
	});

	test("removing the exclusions clears them", () => {
		const fixed = workspace.map((p) => ({ ...p, exclude: [] }));
		expect(findTestExclusions(fixed)).toEqual([]);
	});

	test("an exclusion that does not name test files or hide real tests is ignored", () => {
		const violations = findTestExclusions([
			pkg("@canonical/build-only", {
				exclude: ["node_modules", "dist"],
				testFiles: ["src/a.test.ts"],
			}),
		]);
		expect(violations).toEqual([]);
	});

	test("the allowlist is empty at the time the guard lands", () => {
		expect(ALLOWLIST).toHaveLength(0);
	});
});

describe("pattern forms", () => {
	test.each([
		"src/**/*.test.tsx",
		"**/*.tests.ts",
		"src/**/*.test.{ts,tsx}",
		"**/*.test.*",
		"**/*.test-d.ts",
		"src/lib/a.test.ts",
	])("%s is reported even with no test files yet", (pattern) => {
		const violations = findTestExclusions([
			pkg("@canonical/x", { exclude: [pattern] }),
		]);
		expect(violations).toHaveLength(1);
		expect(violations[0]?.patterns).toEqual([pattern]);
	});

	test("an excluded directory with no test files inside it is ignored", () => {
		expect(
			findTestExclusions([
				pkg("@canonical/x", {
					exclude: ["src/testing/**", "test-fixtures"],
					testFiles: ["src/a.test.ts"],
				}),
			]),
		).toEqual([]);
	});

	test("an excluded directory that contains test files is reported", () => {
		const violations = findTestExclusions([
			pkg("@canonical/pragma-cli", {
				exclude: ["src/testing/**"],
				testFiles: ["src/a.test.ts", "src/testing/behavioral/parity.test.ts"],
			}),
		]);
		expect(violations).toEqual([
			{
				file: "packages/@canonical/pragma-cli/tsconfig.json",
				name: "@canonical/pragma-cli",
				patterns: [],
				hiddenTests: ["src/testing/behavioral/parity.test.ts"],
				checkOmitsTs: false,
			},
		]);
	});
});

describe("test files omitted from include", () => {
	test("a test file outside tsconfig.json include is reported", () => {
		const violations = findTestExclusions([
			pkg("@canonical/design-tokens", {
				include: ["terrazzo.config.ts"],
				testFiles: ["src/conformance.tests.ts", "src/spacing.tests.ts"],
			}),
		]);
		expect(violations).toEqual([
			{
				file: "packages/@canonical/design-tokens/tsconfig.json",
				name: "@canonical/design-tokens",
				patterns: [],
				hiddenTests: ["src/conformance.tests.ts", "src/spacing.tests.ts"],
				checkOmitsTs: false,
			},
		]);
	});

	test("a tsconfig with neither include nor files covers test files unless excluded", () => {
		expect(
			findTestExclusions([
				pkg("@canonical/svelte-app", {
					include: undefined,
					files: undefined,
					exclude: ["test", "src/spa"],
					testFiles: ["src/lib/a.test.ts"],
					checkScript: "bun run check:biome && svelte-check",
				}),
			]),
		).toEqual([]);
	});

	test("a test file listed explicitly in files is covered", () => {
		expect(
			findTestExclusions([
				pkg("@canonical/explicit", {
					include: undefined,
					files: ["src/a.test.ts"],
					testFiles: ["src/a.test.ts"],
				}),
			]),
		).toEqual([]);
	});

	test("a package with test files and no tsconfig.json is reported", () => {
		const violations = findTestExclusions([
			pkg("@canonical/no-tsconfig", {
				file: "packages/@canonical/no-tsconfig/package.json",
				hasTsconfig: false,
				include: undefined,
				testFiles: ["src/a.test.ts"],
			}),
		]);
		expect(violations).toEqual([
			{
				file: "packages/@canonical/no-tsconfig/package.json",
				name: "@canonical/no-tsconfig",
				patterns: [],
				hiddenTests: ["src/a.test.ts"],
				checkOmitsTs: false,
			},
		]);
	});

	test("matchesTsPattern normalizes parent-relative includes and bare directories", () => {
		expect(
			matchesTsPattern(
				"src/lib/Button.test.ts",
				"../ds-app-workplace/src/**/*.ts",
				"packages/svelte/ds-app-workplace",
			),
		).toBe(true);
		expect(matchesTsPattern("test/foo.test.ts", "test", "apps/demo")).toBe(
			true,
		);
		expect(matchesTsPattern("src/foo.test.ts", "test", "apps/demo")).toBe(
			false,
		);
	});
});

describe("check script wiring", () => {
	test("a package defining check:ts without calling it in check is reported", () => {
		const violations = findTestExclusions([
			pkg("@canonical/vitest-config-react", {
				checkScript: "bun run check:biome",
				hasCheckTs: true,
			}),
		]);
		expect(violations).toEqual([
			{
				file: "packages/@canonical/vitest-config-react/tsconfig.json",
				name: "@canonical/vitest-config-react",
				patterns: [],
				hiddenTests: [],
				checkOmitsTs: true,
			},
		]);
	});

	test("a package with TS files and tsconfig.json whose check omits tsc is reported", () => {
		const violations = findTestExclusions([
			pkg("@canonical/design-tokens", {
				checkScript: "bun run check:biome && bun run check:tokens",
				hasCheckTs: false,
				hasTypeScriptFiles: true,
			}),
		]);
		expect(violations[0]?.checkOmitsTs).toBe(true);
	});

	test("a pure JSON tsconfig preset with no TS files and no check:ts is ignored", () => {
		expect(
			findTestExclusions([
				pkg("@canonical/typescript-config", {
					include: undefined,
					hasTypeScriptFiles: false,
					hasCheckTs: false,
					checkScript: "bun run check:biome",
				}),
			]),
		).toEqual([]);
	});

	test.each([
		"bun run check:biome && bun run check:ts",
		"biome check && tsc --noEmit",
		"bun run check:biome && svelte-check --tsconfig ./tsconfig.json",
	])("check script %s satisfies the type-check wiring rule", (checkScript) => {
		expect(findTestExclusions([pkg("@canonical/ok", { checkScript })])).toEqual(
			[],
		);
	});
});

describe("the allowlist", () => {
	const entry = {
		reason: "the file augments a module globally and runs in its own program",
		name: "@canonical/x",
		patterns: ["src/lib/register.types.test.ts"],
		hiddenTests: ["src/lib/register.types.test.ts"],
	};

	test("an entry covering the exact violation lets the package pass", () => {
		expect(
			findTestExclusions(
				[
					pkg("@canonical/x", {
						exclude: ["src/lib/register.types.test.ts"],
						testFiles: ["src/lib/register.types.test.ts"],
					}),
				],
				[entry],
			),
		).toEqual([]);
	});

	test("an entry cannot be stretched to cover a broader exclusion", () => {
		const violations = findTestExclusions(
			[
				pkg("@canonical/x", {
					exclude: ["src/lib/register.types.test.ts", "src/**/*.test.ts"],
					testFiles: ["src/lib/register.types.test.ts"],
				}),
			],
			[entry],
		);
		expect(violations).toHaveLength(1);
	});

	test("an entry cannot absorb an unwired check script", () => {
		const violations = findTestExclusions(
			[
				pkg("@canonical/x", {
					exclude: ["src/lib/register.types.test.ts"],
					testFiles: ["src/lib/register.types.test.ts"],
					checkScript: "bun run check:biome",
				}),
			],
			[entry],
		);
		expect(violations).toHaveLength(1);
	});

	test("an entry for another package does not apply", () => {
		expect(
			findTestExclusions(
				[
					pkg("@canonical/y", {
						exclude: ["src/lib/register.types.test.ts"],
						testFiles: ["src/lib/register.types.test.ts"],
					}),
				],
				[entry],
			),
		).toHaveLength(1);
	});
});

describe("loadTypecheckPackages", () => {
	test("reads JSONC tsconfig, skips template/fixture trees, and loads check scripts", async () => {
		const root = await mkdtemp(join(tmpdir(), "test-exclusions-"));
		try {
			await writeFile(
				join(root, "package.json"),
				JSON.stringify({ workspaces: ["packages/*"] }),
			);
			await mkdir(join(root, "packages/a/src/templates"), { recursive: true });
			await writeFile(
				join(root, "packages/a/package.json"),
				JSON.stringify({
					name: "@canonical/a",
					scripts: {
						check: "bun run check:biome && bun run check:ts",
						"check:ts": "tsc --noEmit",
					},
				}),
			);
			await writeFile(
				join(root, "packages/a/tsconfig.json"),
				'{\n  // a comment\n  "include": ["src/**/*.ts"],\n  "exclude": ["src/**/*.test.ts",],\n}\n',
			);
			await writeFile(join(root, "packages/a/src/foo.test.ts"), "");
			// Template tests are scaffolding assets, not package tests.
			await writeFile(
				join(root, "packages/a/src/templates/bar.test.ts"),
				"",
			);

			const packages = await loadTypecheckPackages(root);

			expect(packages).toEqual([
				{
					dir: "packages/a",
					file: "packages/a/tsconfig.json",
					name: "@canonical/a",
					hasTsconfig: true,
					include: ["src/**/*.ts"],
					files: undefined,
					exclude: ["src/**/*.test.ts"],
					testFiles: ["src/foo.test.ts"],
					hasTypeScriptFiles: true,
					checkScript: "bun run check:biome && bun run check:ts",
					hasCheckTs: true,
				},
			]);
			expect(findTestExclusions(packages)).toHaveLength(1);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});
});
