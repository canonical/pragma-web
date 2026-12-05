/**
 * Tests the 0.x minor-bump rule version.sh applies to lerna's proposal for a
 * pre-release. Each case is the version lerna proposes from the commits since
 * the last release, and the version that is released instead.
 *
 * Run: node --test semver.test.cjs
 */

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { test } = require("node:test");

const SCRIPT = path.join(__dirname, "semver.cjs");

function zeroMajor(current, proposed, preid) {
  return execFileSync(
    "node",
    [SCRIPT, "zero-major", current, proposed, preid],
    {
      encoding: "utf8",
    },
  ).trim();
}

test("a BREAKING CHANGE footer at 0.x bumps the minor", () => {
  assert.equal(
    zeroMajor("0.49.0", "1.0.0-experimental.0", "experimental"),
    "0.50.0-experimental.0",
  );
});

test("a BREAKING CHANGE footer on a minor pre-release takes its next pre-release", () => {
  assert.equal(
    zeroMajor("0.50.0-experimental.0", "1.0.0-experimental.0", "experimental"),
    "0.50.0-experimental.1",
  );
});

test("a BREAKING CHANGE footer on a patch pre-release bumps the minor", () => {
  assert.equal(
    zeroMajor("0.49.1-experimental.2", "1.0.0-experimental.0", "experimental"),
    "0.50.0-experimental.0",
  );
});

test("a BREAKING CHANGE footer under a new identifier restarts the count", () => {
  assert.equal(
    zeroMajor("0.50.0-alpha.2", "1.0.0-beta.0", "beta"),
    "0.50.0-beta.0",
  );
});

test("a ! without footer keeps lerna's proposal", () => {
  // The changelog preset does not parse `type(scope)!:`, so lerna proposes
  // what the other commits ask for, at least a patch.
  assert.equal(
    zeroMajor("0.49.0", "0.49.1-experimental.0", "experimental"),
    "0.49.1-experimental.0",
  );
});

test("a feature keeps lerna's minor proposal", () => {
  assert.equal(
    zeroMajor("0.49.0", "0.50.0-experimental.0", "experimental"),
    "0.50.0-experimental.0",
  );
});

test("a fix keeps lerna's patch proposal", () => {
  assert.equal(
    zeroMajor("0.50.0-experimental.0", "0.50.0-experimental.1", "experimental"),
    "0.50.0-experimental.1",
  );
});

test("a breaking change from 1.x keeps the major bump", () => {
  assert.equal(
    zeroMajor("1.4.0", "2.0.0-experimental.0", "experimental"),
    "2.0.0-experimental.0",
  );
});

test("invalid input exits with status 2", () => {
  assert.throws(
    () => zeroMajor("0.49.0", "not-a-version", "experimental"),
    (error) => error.status === 2,
  );
  assert.throws(
    () => zeroMajor("0.49.0", "1.0.0-experimental.0", "bad.id"),
    (error) => error.status === 2,
  );
});
