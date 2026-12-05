/**
 * Tests discard_bump from version.sh, which undoes a lerna bump before it is
 * redone with the minor pre-release. Each case builds a temporary git
 * repository, records it as version.sh does, writes what lerna would write,
 * then checks that discard_bump restores exactly the recorded state.
 *
 * Run: node --test version.test.cjs
 */

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { afterEach, test } = require("node:test");

const SCRIPT = path.join(__dirname, "version.sh");
const GIT_ENV = {
  GIT_AUTHOR_NAME: "test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "test",
  GIT_COMMITTER_EMAIL: "test@example.com",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
};

const repos = [];

afterEach(() => {
  while (repos.length > 0) {
    fs.rmSync(repos.pop(), { recursive: true, force: true });
  }
});

function write(repo, file, content) {
  fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
  fs.writeFileSync(path.join(repo, file), content);
}

function read(repo, file) {
  return fs.readFileSync(path.join(repo, file), "utf8");
}

function exists(repo, file) {
  return fs.existsSync(path.join(repo, file));
}

function git(repo, ...args) {
  return execFileSync("git", args, {
    cwd: repo,
    env: { ...process.env, ...GIT_ENV },
    encoding: "utf8",
  });
}

/** Creates a repository with `tracked` committed, as {path: content}. */
function makeRepo(tracked) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "lerna-version-test-"));
  repos.push(repo);
  git(repo, "init", "-q", "-b", "main");
  for (const [file, content] of Object.entries(tracked)) {
    write(repo, file, content);
  }
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", "init");
  return repo;
}

/** Runs a bash snippet with version.sh sourced, in `repo`. */
function runSourced(repo, snippet, env = {}) {
  return execFileSync("bash", ["-c", `source "$SCRIPT"\n${snippet}`], {
    cwd: repo,
    env: { ...process.env, ...GIT_ENV, ...env, SCRIPT },
    encoding: "utf8",
  });
}

/** Records the tree, then lets `bump` write files as lerna would, then discards. */
function recordBumpDiscard(repo, bump, env) {
  runSourced(
    repo,
    `snapshot_tracked_files > .git/snapshot && list_untracked_files .git/untracked`,
    env,
  );
  bump();
  runSourced(repo, `discard_bump "$(cat .git/snapshot)" .git/untracked`, env);
}

test("restores the tracked files lerna changed and deletes the ones it created", () => {
  const repo = makeRepo({
    "lerna.json": '{"version":"0.49.0"}\n',
    "CHANGELOG.md": "old\n",
  });
  recordBumpDiscard(repo, () => {
    write(repo, "lerna.json", '{"version":"0.50.0-experimental.0"}\n');
    write(repo, "CHANGELOG.md", "new\n");
    write(repo, "packages/new/CHANGELOG.md", "created\n");
  });
  assert.equal(read(repo, "lerna.json"), '{"version":"0.49.0"}\n');
  assert.equal(read(repo, "CHANGELOG.md"), "old\n");
  assert.equal(exists(repo, "packages/new/CHANGELOG.md"), false);
  assert.equal(git(repo, "status", "--porcelain"), "");
});

test("keeps a dirty tracked file and an untracked file from before the bump", () => {
  const repo = makeRepo({ "README.md": "committed\n", "lerna.json": "0.49.0\n" });
  write(repo, "README.md", "local edit\n");
  write(repo, "notes.txt", "mine\n");
  recordBumpDiscard(repo, () => {
    write(repo, "README.md", "lerna edit over local edit\n");
    write(repo, "lerna.json", "1.0.0-experimental.0\n");
  });
  assert.equal(read(repo, "README.md"), "local edit\n");
  assert.equal(read(repo, "notes.txt"), "mine\n");
  assert.equal(read(repo, "lerna.json"), "0.49.0\n");
});

test("handles names with a space, non-ASCII names and names sharing a prefix", () => {
  const repo = makeRepo({ "café/package.json": "0.49.0\n", "a b/package.json": "0.49.0\n" });
  recordBumpDiscard(repo, () => {
    write(repo, "café/package.json", "1.0.0-experimental.0\n");
    write(repo, "a b/package.json", "1.0.0-experimental.0\n");
    write(repo, "café/CHANGELOG.md", "created\n");
    write(repo, "a b/CHANGELOG.md", "created\n");
    write(repo, "ds-app/CHANGELOG.md", "created\n");
    write(repo, "ds-app-launchpad/CHANGELOG.md", "created\n");
  });
  assert.equal(read(repo, "café/package.json"), "0.49.0\n");
  assert.equal(read(repo, "a b/package.json"), "0.49.0\n");
  for (const file of [
    "café/CHANGELOG.md",
    "a b/CHANGELOG.md",
    "ds-app/CHANGELOG.md",
    "ds-app-launchpad/CHANGELOG.md",
  ]) {
    assert.equal(exists(repo, file), false, file);
  }
  assert.equal(git(repo, "status", "--porcelain"), "");
});

test("does not depend on the locale", () => {
  const repo = makeRepo({ "lerna.json": "0.49.0\n" });
  write(repo, "ds-app-launchpad/notes.txt", "mine\n");
  const env = { LC_ALL: "en_US.UTF-8", LANG: "en_US.UTF-8" };
  recordBumpDiscard(
    repo,
    () => {
      write(repo, "lerna.json", "1.0.0-experimental.0\n");
      write(repo, "ds-app/CHANGELOG.md", "created\n");
      write(repo, "ds-app-launchpad/CHANGELOG.md", "created\n");
      write(repo, "Ds-App/CHANGELOG.md", "created\n");
    },
    env,
  );
  assert.equal(read(repo, "lerna.json"), "0.49.0\n");
  assert.equal(read(repo, "ds-app-launchpad/notes.txt"), "mine\n");
  assert.equal(exists(repo, "ds-app/CHANGELOG.md"), false);
  assert.equal(exists(repo, "ds-app-launchpad/CHANGELOG.md"), false);
  assert.equal(exists(repo, "Ds-App/CHANGELOG.md"), false);
});
