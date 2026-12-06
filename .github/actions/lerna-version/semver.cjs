#!/usr/bin/env node
/**
 * Minimal, dependency-free SemVer 2.0.0 precedence helper for release scripts.
 * See https://semver.org/#spec-item-11 for the precedence rules implemented here.
 *
 * Usage:
 *   node semver.cjs gt <a> <b>   Exit 0 when a > b, exit 1 when a <= b.
 *                                Exit 2 on invalid input (treat as failure).
 *   node semver.cjs max          Read whitespace-separated versions from stdin
 *                                and print the highest one. Exit 1 when no
 *                                valid versions were provided.
 *   node semver.cjs zero-major <current> <proposed> <preid>
 *                                Print the pre-release version to release
 *                                instead of <proposed>: while <current> is
 *                                below 1.0.0 and <proposed> raises the major,
 *                                the version a minor bump gives; otherwise
 *                                <proposed> unchanged. Exit 2 on invalid input.
 */

const SEMVER_RE =
  /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

function parse(version) {
  const match = SEMVER_RE.exec(version.trim());
  if (!match) {
    return null;
  }
  return {
    main: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4] ? match[4].split(".") : [],
  };
}

function compareIdentifiers(a, b) {
  const aIsNumeric = /^\d+$/.test(a);
  const bIsNumeric = /^\d+$/.test(b);
  // Numeric identifiers always have lower precedence than alphanumeric ones.
  if (aIsNumeric && bIsNumeric) {
    return Math.sign(Number(a) - Number(b));
  }
  if (aIsNumeric) {
    return -1;
  }
  if (bIsNumeric) {
    return 1;
  }
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

/** Returns 1 when a > b, -1 when a < b, and 0 when they have equal precedence. */
function compare(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a.main[i] !== b.main[i]) {
      return a.main[i] > b.main[i] ? 1 : -1;
    }
  }
  // A pre-release version has lower precedence than the associated normal version.
  if (a.prerelease.length === 0 && b.prerelease.length === 0) {
    return 0;
  }
  if (a.prerelease.length === 0) {
    return 1;
  }
  if (b.prerelease.length === 0) {
    return -1;
  }
  const length = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < length; i++) {
    // A larger set of pre-release fields has higher precedence, all else equal.
    if (a.prerelease[i] === undefined) {
      return -1;
    }
    if (b.prerelease[i] === undefined) {
      return 1;
    }
    const result = compareIdentifiers(a.prerelease[i], b.prerelease[i]);
    if (result !== 0) {
      return result;
    }
  }
  return 0;
}

/**
 * The next pre-release under `preid` for a minor bump of `current`, as lerna's
 * `--conventional-prerelease` computes it: a new minor pre-release unless
 * `current` already is the pre-release of a minor, which then gets its next
 * pre-release number.
 */
function bumpMinorPrerelease(current, preid) {
  const [major, minor, patch] = current.main;
  if (current.prerelease.length === 0 || patch !== 0) {
    return `${major}.${minor + 1}.0-${preid}.0`;
  }
  const base = `${major}.${minor}.${patch}`;
  const prerelease = [...current.prerelease];
  if (prerelease[0] !== preid) {
    return `${base}-${preid}.0`;
  }
  let last = prerelease.length - 1;
  while (last >= 0 && !/^\d+$/.test(prerelease[last])) {
    last--;
  }
  if (last < 0) {
    prerelease.push("0");
  } else {
    prerelease[last] = String(Number(prerelease[last]) + 1);
  }
  return `${base}-${prerelease.join(".")}`;
}

/**
 * Before 1.0.0 a breaking change bumps the minor. Lerna lowers a major bump to
 * a minor one for stable releases only; under a pre-release identifier it
 * raises the major (0.49.0 -> 1.0.0-experimental.0). Returns the version to
 * release instead of `proposed`.
 */
function capZeroMajor(current, proposed, preid) {
  if (current.main[0] === 0 && proposed.main[0] > 0) {
    return bumpMinorPrerelease(current, preid);
  }
  return null;
}

function main() {
  const [mode, ...args] = process.argv.slice(2);

  if (mode === "gt") {
    const [a, b] = args;
    const parsedA = a === undefined ? null : parse(a);
    const parsedB = b === undefined ? null : parse(b);
    if (!parsedA || !parsedB) {
      console.error(`semver.cjs gt: invalid version(s): "${a}" "${b}"`);
      process.exit(2);
    }
    process.exit(compare(parsedA, parsedB) === 1 ? 0 : 1);
  }

  if (mode === "max") {
    const input = require("node:fs").readFileSync(0, "utf8");
    let maxRaw = null;
    let maxParsed = null;
    for (const raw of input.split(/\s+/)) {
      if (!raw) {
        continue;
      }
      const parsed = parse(raw);
      if (!parsed) {
        console.error(`semver.cjs max: skipping invalid version "${raw}"`);
        continue;
      }
      if (maxParsed === null || compare(parsed, maxParsed) === 1) {
        maxRaw = raw;
        maxParsed = parsed;
      }
    }
    if (maxRaw === null) {
      process.exit(1);
    }
    console.log(maxRaw);
    process.exit(0);
  }

  if (mode === "zero-major") {
    const [currentRaw, proposedRaw, preid] = args;
    const current = currentRaw === undefined ? null : parse(currentRaw);
    const proposed = proposedRaw === undefined ? null : parse(proposedRaw);
    if (!current || !proposed || !preid || !/^[0-9A-Za-z-]+$/.test(preid)) {
      console.error(
        `semver.cjs zero-major: invalid input: "${currentRaw}" "${proposedRaw}" "${preid}"`,
      );
      process.exit(2);
    }
    console.log(capZeroMajor(current, proposed, preid) ?? proposedRaw);
    process.exit(0);
  }

  console.error(
    "Usage: semver.cjs gt <a> <b> | semver.cjs max | semver.cjs zero-major <current> <proposed> <preid>",
  );
  process.exit(2);
}

main();
