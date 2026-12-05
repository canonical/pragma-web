/**
 * Runs the browser suites (the `test` task of the projects tagged `playwright`)
 * inside Playwright's official container image, so a contributor's machine and
 * CI launch the same browsers on the same system libraries.
 *
 * The image is `mcr.microsoft.com/playwright:v<version>-noble`, where <version>
 * is the one Playwright version bun.lock resolves. Its digest is recorded in
 * scripts/playwright-image.json, which Renovate moves together with the
 * playwright package; the script fails, naming both, if the two disagree.
 *
 * Usage, from the repository root:
 *   bun run test:browser                          every project tagged playwright
 *   bun run test:browser --projects=<name>[,…]    only these projects
 *   bun run test:browser affected --base=<ref> --head=HEAD
 *                                                 the affected tagged projects
 * Any other argument is passed to Nx unchanged.
 *
 * Environment:
 *   CONTAINER_ENGINE  `podman` (default) or `docker`.
 *
 * The workspace is mounted at its own path and the dependencies installed on
 * the host are used as they are, so the host must be Linux on the image's
 * architecture. Files the suites write stay owned by the user: Podman maps the
 * user into the container (`--userns=keep-id`), Docker runs as the user's uid.
 * The Bun pinned in .bun-version is installed inside the image, once, into
 * node_modules/.cache/test-browser, and mounted on the image's PATH.
 */
import { existsSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");
const IMAGE_FILE = join(ROOT, "scripts/playwright-image.json");
const IMAGE_PATTERN =
	/^mcr\.microsoft\.com\/playwright:v(\d+\.\d+\.\d+)-noble@sha256:[0-9a-f]{64}$/;

/** Environment variables passed into the container when they are set. */
const PASSED_ENV = [
	"CI",
	"GITHUB_ACTIONS",
	"NX_PROFILE",
	"NX_SELF_HOSTED_REMOTE_CACHE_SERVER",
	"NX_SELF_HOSTED_REMOTE_CACHE_ACCESS_TOKEN",
];

function fail(message: string): never {
	console.error(`test:browser: ${message}`);
	process.exit(1);
}

/** The one Playwright version bun.lock resolves. */
function lockedPlaywrightVersion(): string {
	const lock = readFileSync(join(ROOT, "bun.lock"), "utf8");
	const versions = new Set(
		[...lock.matchAll(/\["playwright@([^"]+)"/g)].map((match) => match[1]),
	);
	if (versions.size !== 1) {
		fail(
			`bun.lock must resolve exactly one playwright version, found ${versions.size}: ${[...versions].join(", ") || "none"}`,
		);
	}
	return [...versions][0] as string;
}

/** The image reference recorded for that version, tag and digest. */
function imageFor(version: string): string {
	const { image } = JSON.parse(readFileSync(IMAGE_FILE, "utf8")) as {
		image?: string;
	};
	const match = image?.match(IMAGE_PATTERN);
	if (!image || !match) {
		fail(
			`${relative(ROOT, IMAGE_FILE)} must hold "image": "mcr.microsoft.com/playwright:v<version>-noble@sha256:<digest>"`,
		);
	}
	if (match[1] !== version) {
		fail(
			`bun.lock resolves playwright ${version} but ${relative(ROOT, IMAGE_FILE)} names the image for ${match[1]}; move both to the same version`,
		);
	}
	return image;
}

/** The Nx command the container runs, from the script's own arguments. */
function nxArguments(args: string[]): string[] {
	if (args[0] === "affected") {
		return [
			"affected",
			"-t",
			"test",
			"--exclude=*,!tag:playwright",
			...args.slice(1),
		];
	}
	const named = args.some(
		(arg) => arg === "-p" || arg.startsWith("--projects"),
	);
	return [
		"run-many",
		"-t",
		"test",
		...(named ? [] : ["--projects=tag:playwright"]),
		...args,
	];
}

function run(command: string[]): number {
	console.log(`$ ${command.join(" ")}`);
	return Bun.spawnSync(command, { stdio: ["inherit", "inherit", "inherit"] })
		.exitCode;
}

const engine = process.env.CONTAINER_ENGINE ?? "podman";
if (engine !== "podman" && engine !== "docker") {
	fail(`CONTAINER_ENGINE must be podman or docker, not "${engine}"`);
}
if (!Bun.which(engine)) {
	fail(
		`${engine} is not installed; see "Running the browser suites" in the README`,
	);
}
if (!existsSync(join(ROOT, "node_modules"))) {
	fail("node_modules is missing; run bun install first");
}

const image = imageFor(lockedPlaywrightVersion());
const bunVersion = readFileSync(join(ROOT, ".bun-version"), "utf8").trim();
const bunPrefix = join(
	ROOT,
	"node_modules/.cache/test-browser",
	`bun-${bunVersion}`,
);
const bunExecutable = join(bunPrefix, "node_modules/bun/bin/bun.exe");

const mounts = ["-v", `${ROOT}:${ROOT}`];
// A git worktree keeps its repository outside the checkout; Nx needs it to
// compute the affected projects.
const gitCommonDir = resolve(
	ROOT,
	Bun.spawnSync(["git", "rev-parse", "--git-common-dir"], { cwd: ROOT })
		.stdout.toString()
		.trim(),
);
if (relative(ROOT, gitCommonDir).startsWith("..")) {
	mounts.push("-v", `${gitCommonDir}:${gitCommonDir}`);
}

const user =
	engine === "podman"
		? ["--userns=keep-id"]
		: ["--user", `${process.getuid?.()}:${process.getgid?.()}`];

const containerRun = (
	tty: boolean,
	withBun: boolean,
	command: string[],
): string[] => [
	engine,
	"run",
	"--rm",
	"--init",
	...(tty ? ["--tty"] : []),
	// Chromium needs more shared memory than a container's default.
	"--ipc=host",
	// Reaches the Nx cache server CI starts on the host's localhost.
	"--network=host",
	// SELinux hosts would otherwise refuse access to the mounted workspace.
	"--security-opt=label=disable",
	...user,
	...mounts,
	// Nx starts each task in a fresh shell whose PATH is the image's default,
	// so Bun is mounted where that PATH finds it, once as bun and once as bunx.
	...(withBun
		? [
				"-v",
				`${bunExecutable}:/usr/local/bin/bun:ro`,
				"-v",
				`${bunExecutable}:/usr/local/bin/bunx:ro`,
			]
		: []),
	"--workdir",
	ROOT,
	"--env",
	"HOME=/tmp/test-browser-home",
	"--env",
	"NX_DAEMON=false",
	...PASSED_ENV.filter((name) => process.env[name] !== undefined).flatMap(
		(name) => ["--env", name],
	),
	image,
	...command,
];

run([engine, "--version"]);

if (!existsSync(bunExecutable)) {
	const installed = run(
		containerRun(false, false, [
			"npm",
			"install",
			"--prefix",
			bunPrefix,
			"--no-save",
			"--no-audit",
			"--no-fund",
			`bun@${bunVersion}`,
		]),
	);
	if (installed !== 0)
		fail(`installing Bun ${bunVersion} inside the image failed`);
}

process.exit(
	run(
		containerRun(Boolean(process.stdout.isTTY), true, [
			"bun",
			"x",
			"nx",
			...nxArguments(process.argv.slice(2)),
		]),
	),
);
