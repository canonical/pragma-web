# CI/CD

This document explains Pragma's continuous integration and deployment pipeline. It covers the philosophy behind the pipeline design, the workflows that implement it, and practical guidance for working with builds and releases.

## Goals

A working CI pipeline achieves: correctness at every layer (compile, lint, test, visual), fast feedback while context is fresh, confidence that passing main is publishable, reproducibility between local and CI environments, and visual stability through Chromatic baselines.

These goals require certain infrastructure to be in place.

## Prerequisites

### Secrets

- One Chromatic project token per Storybook package, as a repository secret. Each package names its secret in the `chromatic.secret` field of its `package.json` (for example `CHROMATIC_TOKEN_CANONICAL_REACT_DS_GLOBAL`).

npm publishing requires **no token secret**. It uses [OIDC trusted publishing](https://docs.npmjs.com/trusted-publishers): the publish job has `id-token: write` permission and GitHub mints a short-lived npm token at publish time. Each package must have a trusted publisher configured once on npmjs.com (repo `canonical/pragma-web`, workflow `tag.yml`). See [How to publish a package](./how-to-guides/PUBLISH_A_PACKAGE.md#authentication-oidc-trusted-publishing).

### Repository Settings

- The `build-gate` job, shown as "Pull request checks pass", is the check to require; the rulesets require no status check today
- Actions permissions for creating tags and pushing version commits
- Trusted publisher configured per package on npmjs.com (enables OIDC publishing)

### Local Alignment

Ensure your local environment matches the [prerequisites in the main README](../README.md#prerequisites). Run `bun install` after pulling to sync dependencies.

## Why This Pipeline Exists

Design system monorepos present unique challenges for continuous integration. Changes to foundational packages like `ds-types` or `styles-primitives` cascade through many dependent packages. Visual correctness matters as much as functional correctness; a button that passes all unit tests but renders with the wrong colour is still broken. Multiple teams consume these packages, so regressions have wide impact.

The pipeline addresses these challenges through layered verification. Each layer catches a different class of problem.

**Build** compiles TypeScript to JavaScript and copies CSS files to distribution directories. Build failures indicate syntax errors, missing imports, or type errors that prevent compilation. Every package must build successfully before any other checks run.

**Check** enforces code standards. Biome verifies formatting and linting rules. TypeScript verifies type correctness with `--noEmit`. Webarchitect verifies that packages conform to architectural rules like license requirements and export structure. Check failures indicate code that works but violates project conventions.

**Test** verifies behaviour. Vitest runs unit tests and SSR tests for each package. Test failures indicate code that compiles and follows conventions but does not behave correctly.

**Visual** verifies appearance. Chromatic captures screenshots of every Storybook story and compares them against baselines. Visual failures indicate code that works correctly but looks wrong.

This layering means that when a check fails, you know what category of problem to investigate. A build failure is different from a test failure, which is different from a visual regression.

## Tooling Decisions

The pipeline uses several tools, each chosen for specific reasons.

**Lerna** manages versioning and publishing. It understands the monorepo structure, tracks which packages have changed since the last release, generates changelogs from conventional commits, and publishes packages to npm in the correct dependency order. Lerna's fixed versioning mode keeps all packages at the same version number, eliminating compatibility matrices.

**Nx** provides task orchestration and caching. When you run `bun run build`, Nx determines the dependency graph between packages and builds them in the correct order. When you run the same command again, Nx skips packages that haven't changed. The `setup-env` action persists the Nx cache across CI runs using `actions/cache`, so this caching benefits CI as well as local development — subsequent jobs within the same PR and across PRs on the same branch reuse prior build outputs.

**Bun** handles package management. It resolves workspace dependencies, installs packages, and runs scripts. Bun is significantly faster than npm or yarn for these operations. However, Bun does not yet fully support all Node.js APIs that Storybook and Lerna require.

**Node.js** runs Storybook and Lerna. The pipeline installs both Bun and Node, using Bun for package management and Node for tools that require fuller Node.js compatibility. The build matrix tests against Node 24 (LTS) and Node 26 (current) to catch compatibility issues.

The supported range is `^24.0.0 || ^26.0.0`, declared in the root `package.json` and in every package that states `engines.node`. **The matrix tests every major in that range**, so no package claims support for a Node line the CI does not run. Node 22 left the range and the matrix together.

**Chromatic** provides visual regression testing. It captures screenshots of Storybook stories, stores baselines, and highlights visual differences between builds. The Storybook publishing workflows publish only the Storybooks a change affects, as Nx's project graph decides, so changes to `react-ds-global` only trigger visual tests for that package and its dependents. This conserves snapshot credits while ensuring visual changes are reviewed. They are focused solely on visual baselines — they do not run code quality checks or tests. Correctness is owned by `verify.pull-request.yml` (on pull requests) and `verify.main.yml` (on main).

## Caching

CI uses `actions/cache` in the `setup-env` composite action to persist three things across jobs and runs:

- **`node_modules/`** — keyed on the runner's OS release, the Node version and the hash of `bun.lock` and `.bun-version`. Eliminates redundant dependency downloads.
- **`~/.bun/install/cache/`** — Bun's global download cache. Speeds up `bun install` even when `node_modules` misses.
- **`/tmp/nx-remote-cache/`** — the task outputs the local Nx cache server stores. It is restored from the exact commit if saved, else from the newest entry of the branch, then of `main`; Nx uses a restored result only when the task's inputs hash to it. It is saved only by `verify.pull-request.yml`'s unit-test and browser-suite jobs (the newest commit of a pull request, since a push cancels the run before it; the browser-suite job under its own `-browser-` key family) and by `verify.main.yml`'s build job, dropping the entries no job has used for more than seven days.

The cache pruning workflows (`prune-caches.pull-request.yml`, `prune-caches.daily.yml` and `prune-caches.manual.yml`, calling `_prune-caches.yml`) delete every cache of a closed pull request, and every cache superseded by a newer one of the same family on the same ref, when a pull request closes and daily, so the repository's Actions cache stays under GitHub's 10 GB limit.

The `setup-env` action sets up the toolchain (Node, Bun), restores the caches, installs the dependencies, starts the Nx cache server and runs the `build-command` each workflow writes; it never checks or tests. In CI, `bun install` runs with `--ignore-scripts` to prevent the `prepare` lifecycle hook from triggering a full monorepo build. Workflows that need a build invoke it explicitly (e.g. `nx affected -t build:all` in `verify.pull-request.yml`) or rely on Nx's transitive `dependsOn` configuration (e.g. `test` depends on `^build`).

Locally, `bun install` still triggers the `prepare` hook and builds the workspace automatically. This divergence is intentional: local development prioritises convenience, while CI prioritises explicit, cacheable steps.

## Shared actions

The steps every Pragma monorepo runs the same way are composite actions shared from canonical/pragma-core's `ci/actions/` folder: `setup-env`, `save-nx-cache`, `prune-caches`, `setup-git`, `bump-versions`, `publish-packages`, `create-release`, `apply-type-label` and `compute-title-scopes`. Each has a README there stating its inputs, outputs, what it changes and what it never does; every input is required and written in the workflow that calls it. This repository's workflows pin each one to a full pragma-core commit SHA, with the core release of that commit in a comment:

```yaml
uses: canonical/pragma-core/ci/actions/setup-env@<full sha> # <core tag>
```

Renovate's shared preset groups the bumps of these pins into one pull request when pragma-core tags a release, so the whole pipeline runs against the new commit before it merges.

`.github/actions/` keeps only this repository's own steps: `build-implementations-dataset`, `detect-browser-suites`, `detect-os-release`, `start-image-pull`, `select-storybooks`, `apply-issue-form-labels`, `check-patch-applies` and `require-branch`.

Workflow files are named `<purpose>.<trigger>.yml`; a purpose with several triggers has one thin file per trigger calling a local `_<purpose>.yml` that holds the jobs. `tag.yml` keeps its name, as npm's trusted publishers name that file. `.github/zizmor.yml` configures zizmor, the workflow security audit. pragma-core runs actionlint, shellcheck and zizmor on its own CI files in every pull request; this repository does not run them in CI yet, so a change under `.github/` is linted by hand with the same pinned versions.

## Workflows

### Pull request checks (verify.pull-request.yml)

The pull request workflow runs on every PR. Its test jobs are written out in the workflow, so a reader sees which suites run where:

- **Build, check and unit tests**, one job per Node version in the matrix below. Each builds the affected packages, runs their `check`, and runs their `test` except for the projects tagged `playwright`.
- **Browser suites**, one job on the newest LTS (Node 24), in parallel with the unit tests. It runs the `test` task of every affected project tagged `playwright` (the Svelte libraries, the vanilla adapter and the Svelte boilerplate), whose suites launch real browsers. Browsers do not vary with Node, so these suites run once instead of once per Node version. The job runs `bun run test:browser affected`, the same root script a contributor runs locally: it starts Playwright's container image (`mcr.microsoft.com/playwright:v<version>-noble`, the version read from `bun.lock` and the digest from `scripts/playwright-image.json`) with Podman, which the runner image ships, and runs those `test` tasks through Nx inside it. The image carries the browsers, their system libraries and Node 24, so the job installs no browsers. A first step starts pulling the image in the background, so the pull overlaps the job's setup, and the script waits for it. After setup, a step tests the detection itself (`bun run test:browser:detect`: the script on a scratch repository, with Nx stood in for, in a fraction of a second), since its answers decide whether the steps after it run at all. The detection step then gives two outputs. `required` says whether any project tagged `playwright` is affected; when none is, the browser step is skipped. `keyboard-walks` says whether the keyboard walks are needed: a file under `packages/*/dataviews` changed and a project with a `test:keyboard` task is affected. The walks are that task of a DataViews binding; they drive the binding's built Storybook in Chromium, in the same image, through `bun run test:browser affected --target=test:keyboard`, and the task builds the Storybook first. A change that reaches DataViews only through a dependency or a root file does not start them, so a pull request that touches none of what they walk does not pay for them. The detection fails open: if a query fails or finds no tagged project at all, both outputs are true, and the browser suites and the keyboard walks run. The README's "Running the browser suites" section explains the script.

```yaml
strategy:
  matrix:
    node-version: ['24', '26']
```

Bun is not a matrix axis. It is pinned once in `.bun-version` at the repository root, which every `setup-bun` step reads through `bun-version-file`, so a bump moves every job at once.

Build outputs are shared between jobs and commits through the Nx cache (see [Caching](#caching)), so a job reuses what an earlier run already built.

A separate `build-gate` job, shown as "Pull request checks pass", waits for the unit-test, browser-suite, implementation graph and workspace range jobs, and fails unless every one of them succeeded: a failed, cancelled or skipped job fails it. It is the check to require in branch protection; the rulesets require no status check today (see [Repository Settings](#repository-settings)).

`verify.main.yml` and `tag.yml` split their tests the same way: a "Unit tests pass" job (`nx run-many -t test --exclude=tag:playwright`) and a "Browser suites pass" job (`bun run test:browser`, every project tagged `playwright`, in the same image), both after the build job.

### Release (tag.yml)

The tag workflow creates releases. It runs manually from GitHub Actions and only works from the main branch.

The workflow accepts a release type input with five options: `experimental`, `alpha`, `beta`, `rc`, and `stable`. This determines how versions are bumped. Pre-release types append an identifier and increment a pre-release number (e.g., `0.11.0` → `0.12.0-beta.0` → `0.12.0-beta.1`). The stable type graduates the current pre-release to a stable version (e.g., `0.12.0-rc.0` → `0.12.0`).

The workflow has these jobs:

1. **build** builds every package; **check**, **test** and **browser-suites** then run the checks, the unit tests and the browser suites on the release candidate
2. **version** bumps version numbers, regenerates the implementation graph data, generates changelogs, commits, and creates a git tag. It runs in the `release` environment, the only place its `DEPLOY_KEY` secret is readable
3. **publish** checks out the tagged commit, builds all packages, publishes them to npm via OIDC trusted publishing (`id-token: write`; no `NODE_AUTH_TOKEN`), builds the implementations dataset and attaches it to the GitHub Release

The version job uses Lerna's conventional commit analysis to determine version bumps. A `feat:` commit triggers a minor bump and a `fix:` commit a patch bump. Before 1.0.0 a `BREAKING CHANGE:` footer bumps the minor version, never the major.

### Storybook publishing (publish-storybooks.pull-request.yml, publish-storybooks.main.yml)

Each Storybook package declares a top-level `chromatic` key in its `package.json`, naming its token secret and its externals, the paths outside the package whose change rebuilds every story. Both workflows call `_publish-storybooks.yml`, whose first job asks Nx which projects the change affects and keeps those with the key (`.github/actions/select-storybooks`); a matrix job then publishes each selected Storybook. A draft pull request, or one labelled `Chromatic: skip`, publishes nothing.

The publishing workflows do not run `check` or `test` — correctness is enforced by the pull request checks.

On pull requests, Chromatic requires manual approval for visual changes. On pushes to main, changes are automatically accepted as new baselines. This allows reviewing visual changes during PR review while keeping baselines current after merge.

## How to Release

Releases require write access to the repository and must run from the main branch.

Before starting a release, verify that:
- You are on the main branch with no uncommitted changes
- The latest CI build on main passed
- You have determined the appropriate release type

To create a release:

1. Navigate to Actions in the GitHub repository
2. Select "Release" from the workflow list
3. Click "Run workflow"
4. Select the release type from the dropdown
5. Click "Run workflow" to start

The workflow takes about 15 to 25 minutes to complete. You can monitor progress in the Actions tab. When finished, the workflow will have:

- Committed version bumps to all package.json files
- Updated CHANGELOG.md files with entries from conventional commits
- Created a git tag (e.g., `v0.12.0`)
- Published all public packages to npm

Verify the release by checking:
- The git tag appears in the repository's tag list
- Packages appear on npm with the correct version
- The CHANGELOG.md files contain expected entries

## Troubleshooting

### Build fails in CI but works locally

This usually indicates an environment difference. Check which Node version the failing job used and ensure your local Node matches. Run `node --version` and compare against the matrix configuration.

Clear local caches and rebuild from scratch:

```bash
bun run special:clean
bun install
bun run build
bun run check
bun run test
```

If the failure involves Nx caching, the CI cache may contain stale artifacts. Nx caches are keyed by file content hashes; if a file changed in a way that doesn't affect its hash (unlikely but possible), the cache may serve outdated results. Re-running the workflow usually resolves this. If the problem persists, the Nx cache can be busted by pushing a trivial change (the cache key includes `github.sha`).

### Chromatic shows unexpected visual changes

Review the visual diff in Chromatic's web interface. Each changed story shows a side-by-side comparison with highlighted differences.

If the changes are intentional (you updated styles or component structure), accept them in Chromatic. Accepting creates new baselines for future comparisons.

If the changes are unintentional, investigate the cause. Common sources include:
- Font rendering differences between environments
- Timing-dependent animations captured at different frames
- CSS changes in shared style packages

For font issues, ensure Storybook loads fonts consistently. For animation issues, consider disabling animations in Storybook's test mode or using Chromatic's delay options.

### NPM publish fails with "version already exists"

This happens when a previous release attempt partially succeeded: the version commit and tag are on `main`, but publishing failed partway through, so some packages are on npm and others are not. The publish step uses `lerna publish from-package`, which publishes only the versions the registry lacks, so re-running it is safe.

To recover, run the Release workflow again with **publish_version** set to the stranded version (for example `0.12.0`, without `v`). It skips the build and the bump, checks out that tag, publishes what is missing and creates or updates the GitHub Release. Never delete a release tag or force-push `main`.

To release again after a failed publish when nothing has changed since the stranded tag, run the workflow with **force_publish** ticked, which bumps and publishes every package.

### npm publish fails with E404 / authentication errors

npm publishing uses OIDC trusted publishing, not a token. An `E404 Not found` or auth failure on `lerna publish` usually means the OIDC trust is not set up correctly:

1. Confirm the package has a trusted publisher configured on npmjs.com (repo `canonical/pragma-web`, workflow `tag.yml`, environment blank). See [How to publish a package](./how-to-guides/PUBLISH_A_PACKAGE.md#authentication-oidc-trusted-publishing).
2. Confirm the publish job in `tag.yml` has `permissions: id-token: write`.
3. Confirm the runner's npm is `>= 11.5.1` (Node 24 ships a compatible npm).
4. For a brand-new package never published before, OIDC cannot be pre-configured — do the first publish manually, then add the trusted publisher.

### Workflow cannot find Chromatic secrets

Chromatic workflows require `CHROMATIC_TOKEN_*` repository secrets. If missing or expired, get the project token from Chromatic's project settings and add it as the appropriate `CHROMATIC_TOKEN_*` secret.

Secrets are only available to workflows running in the repository context, not from forks. Pull requests from forks will not have access to secrets, which is why Chromatic workflows skip or fail gracefully for fork PRs.
