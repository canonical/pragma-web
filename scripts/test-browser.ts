/**
 * Runs the browser suites (the `test` task of the projects tagged `playwright`)
 * inside Playwright's official container image, so a contributor's machine and
 * CI launch the same browsers on the same system libraries. Naming a target
 * runs that task instead, on every project that has it: the keyboard walks
 * are the `test:keyboard` task.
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
 *   bun run test:browser --target=<task>          every project with that task
 *   bun run test:browser affected --target=<task> --base=<ref> --head=HEAD
 *                                                 the affected ones with it
 * Any other argument is passed to Nx unchanged.
 *
 * Environment:
 *   CONTAINER_ENGINE           `podman` (default) or `docker`.
 *   TEST_BROWSER_DEPENDENCIES  `host` (default on Linux) mounts the host's
 *                              node_modules; `volume` (default elsewhere)
 *                              installs the dependencies inside the image into
 *                              a named volume, pragma-web-node-modules-<arch>.
 *   PLAYWRIGHT_IMAGE_PULL_STATUS, PLAYWRIGHT_IMAGE_PULL_PID
 *                              set by CI's start-image-pull action: the script
 *                              waits for that background pull to end first.
 *
 * The workspace is mounted at its own path. On Linux the dependencies the host
 * installed are used as they are; on macOS or Windows they are builds for that
 * system, so a named volume holds a Linux install over node_modules instead.
 * Files the suites write stay owned by the user: Podman maps the user into the
 * container (`--userns=keep-id`), Docker runs as the user's uid. The Bun pinned
 * in .bun-version is installed inside the image, once, into the user's cache
 * folder, and mounted on the image's PATH.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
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

/**
 * Prints the reason and exits with status 1.
 *
 * @note Impure — writes to stderr and ends the process.
 */
function fail(message: string): never {
	console.error(`test:browser: ${message}`);
	process.exit(1);
}

/**
 * Reads the one Playwright version bun.lock resolves.
 *
 * @note Impure — reads bun.lock.
 */
function readLockedPlaywrightVersion(): string {
	const lock = readFileSync(join(ROOT, "bun.lock"), "utf8");
	const versions = new Set(
		[...lock.matchAll(/\["playwright@([^"]+)"/g)].map((match) => match.at(1)),
	);
	const [version, ...others] = versions;
	if (!version || others.length > 0) {
		fail(
			`bun.lock must resolve exactly one playwright version, found ${versions.size}: ${[...versions].join(", ") || "none"}`,
		);
	}
	return version;
}

/**
 * Reads the image reference, tag and digest, recorded for that version.
 *
 * @note Impure — reads scripts/playwright-image.json.
 */
function readImageFor(version: string): string {
	const { image } = JSON.parse(readFileSync(IMAGE_FILE, "utf8")) as {
		image?: string;
	};
	const imageVersion = image?.match(IMAGE_PATTERN)?.at(1);
	if (!image || !imageVersion) {
		fail(
			`${relative(ROOT, IMAGE_FILE)} must hold "image": "mcr.microsoft.com/playwright:v<version>-noble@sha256:<digest>"`,
		);
	}
	if (imageVersion !== version) {
		fail(
			`bun.lock resolves playwright ${version} but ${relative(ROOT, IMAGE_FILE)} names the image for ${imageVersion}; move both to the same version`,
		);
	}
	return image;
}

/**
 * Builds the Nx command the container runs from the script's own arguments.
 *
 * Without a target the command runs `test` on the projects tagged
 * `playwright`. A target the arguments name (`-t`, `--target`, `--targets`)
 * replaces both: Nx then runs it on every project that has it.
 */
function buildNxArguments(args: string[]): string[] {
	const isAffected = args.at(0) === "affected";
	const command = isAffected ? "affected" : "run-many";
	const rest = isAffected ? args.slice(1) : args;
	const hasTarget = rest.some(
		(arg) => arg === "-t" || /^--targets?(=|$)/.test(arg),
	);
	if (hasTarget) return [command, ...rest];
	if (isAffected) {
		return [command, "-t", "test", "--exclude=*,!tag:playwright", ...rest];
	}
	const named = rest.some(
		(arg) => arg === "-p" || arg.startsWith("--projects"),
	);
	return [
		command,
		"-t",
		"test",
		...(named ? [] : ["--projects=tag:playwright"]),
		...rest,
	];
}

/**
 * Runs a command with the terminal attached and returns its exit code.
 *
 * @note Impure — starts a process.
 */
function run(command: string[]): number {
	console.log(`$ ${command.join(" ")}`);
	return Bun.spawnSync(command, { stdio: ["inherit", "inherit", "inherit"] })
		.exitCode;
}

/**
 * Waits for the background pull CI starts early in the job, so the container
 * run does not start a second pull of the same image.
 *
 * @note Impure — polls a process and reads its status file.
 */
function waitForBackgroundPull(): void {
	const status = process.env.PLAYWRIGHT_IMAGE_PULL_STATUS;
	if (!status) return;
	const pid = Number(process.env.PLAYWRIGHT_IMAGE_PULL_PID);
	const started = Date.now();
	const isPullRunning = () => {
		try {
			process.kill(pid, 0);
			return true;
		} catch {
			return false;
		}
	};
	while (!existsSync(status) && pid > 0 && isPullRunning()) Bun.sleepSync(500);
	const waited = ((Date.now() - started) / 1000).toFixed(1);
	const result = existsSync(status)
		? readFileSync(status, "utf8").trim().split(" ")
		: [];
	console.log(
		result.length === 2
			? `Background image pull ended with code ${result.at(0)} after ${result.at(1)} s; waited ${waited} s for it.`
			: `Background image pull left no status; waited ${waited} s. The container run pulls the image if needed.`,
	);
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
const dependencies =
	process.env.TEST_BROWSER_DEPENDENCIES ??
	(process.platform === "linux" ? "host" : "volume");
if (dependencies !== "host" && dependencies !== "volume") {
	fail(
		`TEST_BROWSER_DEPENDENCIES must be host or volume, not "${dependencies}"`,
	);
}
if (dependencies === "host" && !existsSync(join(ROOT, "node_modules"))) {
	fail("node_modules is missing; run bun install first");
}
const arch = { x64: "amd64", arm64: "arm64" }[process.arch as string];
if (!arch) fail(`Playwright's image has no build for ${process.arch}`);

const image = readImageFor(readLockedPlaywrightVersion());
const bunVersion = readFileSync(join(ROOT, ".bun-version"), "utf8").trim();
// Outside node_modules, which the volume may hide, and on a path Podman's and
// Docker's virtual machines share with macOS hosts.
const bunPrefix = join(
	process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache"),
	"pragma-web/test-browser",
	`bun-${bunVersion}-linux-${arch}`,
);
const bunExecutable = join(bunPrefix, "node_modules/bun/bin/bun.exe");
const volume = `pragma-web-node-modules-${arch}`;

const mounts = ["-v", `${ROOT}:${ROOT}`];
if (dependencies === "volume") {
	mounts.push("-v", `${volume}:${join(ROOT, "node_modules")}`);
}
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

const uid = process.getuid?.() ?? 0;
const gid = process.getgid?.() ?? 0;
const user =
	engine === "podman" ? ["--userns=keep-id"] : ["--user", `${uid}:${gid}`];

const buildContainerRun = (tty: boolean, command: string[]): string[] => [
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
	"-v",
	`${bunPrefix}:${bunPrefix}`,
	// Nx starts each task in a fresh shell whose PATH is the image's default,
	// so Bun is mounted where that PATH finds it, once as bun and once as bunx.
	...(existsSync(bunExecutable)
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
	// Bun's download cache lives in the volume, beside the install it feeds.
	...(dependencies === "volume"
		? [
				"--env",
				`BUN_INSTALL_CACHE_DIR=${join(ROOT, "node_modules/.cache/bun-install")}`,
			]
		: []),
	...PASSED_ENV.filter((name) => process.env[name] !== undefined).flatMap(
		(name) => ["--env", name],
	),
	image,
	...command,
];

/**
 * Runs a command and exits with status 1, naming the step, if it fails.
 *
 * @note Impure — starts a process and may end this one.
 */
function runOrFail(command: string[], what: string): void {
	if (run(command) !== 0) fail(`${what} failed`);
}

run([engine, "--version"]);
waitForBackgroundPull();

if (!existsSync(bunExecutable)) {
	mkdirSync(bunPrefix, { recursive: true });
	runOrFail(
		buildContainerRun(false, [
			"npm",
			"install",
			"--prefix",
			bunPrefix,
			"--no-save",
			"--no-audit",
			"--no-fund",
			`bun@${bunVersion}`,
		]),
		`installing Bun ${bunVersion} inside the image`,
	);
}

if (dependencies === "volume") {
	// A new volume belongs to root under Docker; hand it to the user. Rootless
	// Podman creates it as the user already.
	if (engine === "docker") {
		runOrFail(
			[
				engine,
				"run",
				"--rm",
				"-v",
				`${volume}:/volume`,
				image,
				"chown",
				`${uid}:${gid}`,
				"/volume",
			],
			`handing the ${volume} volume to the user`,
		);
	}
	runOrFail(
		buildContainerRun(false, ["bun", "install", "--ignore-scripts"]),
		"installing the dependencies inside the image",
	);
}

process.exit(
	run(
		buildContainerRun(Boolean(process.stdout.isTTY), [
			"bun",
			"x",
			"nx",
			...buildNxArguments(process.argv.slice(2)),
		]),
	),
);
