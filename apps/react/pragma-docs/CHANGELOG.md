# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [0.54.0](https://github.com/canonical/pragma-web/compare/v0.53.0...v0.54.0) (2026-12-22)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.53.0](https://github.com/canonical/pragma-web/compare/v0.53.0-experimental.0...v0.53.0) (2026-12-20)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.53.0-experimental.0](https://github.com/canonical/pragma-web/compare/v0.52.0...v0.53.0-experimental.0) (2026-12-20)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.52.0](https://github.com/canonical/pragma-web/compare/v0.51.0...v0.52.0) (2026-12-17)

### Bug Fixes

* **monorepo:** makes the root build, check and test gates pass on Windows ([#1795](https://github.com/canonical/pragma-web/issues/1795)) ([69cb80f](https://github.com/canonical/pragma-web/commit/69cb80f9f04bc6731190e23fbbaa944f20d96404))
* **pragma-docs:** raises relay-runtime-network to ^0.1.2 ([#1757](https://github.com/canonical/pragma-web/issues/1757)) ([fcf3149](https://github.com/canonical/pragma-web/commit/fcf31493da9f89c4d0aca32d9b08768f62d6ba8c))


# [0.51.0](https://github.com/canonical/pragma-web/compare/v0.50.0...v0.51.0) (2026-12-06)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.50.0](https://github.com/canonical/pragma-web/compare/v0.49.0...v0.50.0) (2026-12-05)

* feat(router-core)!: groups a record of routes (#1494), closes [#1494](https://github.com/canonical/pragma-web/issues/1494)
* feat(router-core)!: passes an application context to warm and types middleware without a cast (#1831) ([5a71ff9](https://github.com/canonical/pragma-web/commit/5a71ff946a3bac21e84e8d568170cf04557e565e)), closes [#1831](https://github.com/canonical/pragma-web/issues/1831)

### Features

* **pragma-docs:** generates the Relay schema from pinned ref packages and gates it in check ([#1493](https://github.com/canonical/pragma-web/issues/1493)) ([f389bc1](https://github.com/canonical/pragma-web/commit/f389bc13ca8137b9e8183901bcbdbd36b4f79879))

### BREAKING CHANGES

* calling a RouteMiddleware directly returns AnyRoute,
  not the route type passed in. A warm that a middleware wraps receives
  params typed Readonly<Record<string, unknown>> instead of unknown.

  * refactor(boilerplate-vite,pragma-docs): writes withAuth without type assertions

  * docs(router): documents warm context and middleware typed over AnyRoute

  * test(router-core): drops the separate type-test program for warm context

  Types carry no test files. The undeclared context type stays checked inline in createRouter.test.ts, and the parameter labels now read navigation rather than context.

  * docs(router): notes that a context declaration covers the whole program

  Every createRouter call must then pass context; declaring T | undefined keeps it optional. Samples use a real Relay call, and the cookbook notes that router types describe routes as declared.
* group no longer accepts a list of routes. Pass a record
  and spread the result into the route map:

    // before
    const [account, login] = group(publicLayout, [routes.account, routes.login] as const);
    const appRoutes = { account, login };

    // after
    const appRoutes = { ...group(publicLayout, { account: routes.account, login: routes.login }) };

  ---------
* NavigationContext now has a required context field.
  Code that builds a NavigationContext by hand, for example to call a
  warm in a test, must add it.

  * feat(router-core)!: types middleware over AnyRoute

  RouteMiddleware is now (route: AnyRoute) => AnyRoute. The router already
  erases routes to AnyRoute while applying middleware and keeps the route
  map's own types for its result, so a middleware can replace warm or
  content without a type assertion.

  AnyRoute's warm takes its params as a readonly record, the same type
  render() accepts, so a wrapped warm can build a path from them.


# [0.49.0](https://github.com/canonical/pragma-web/compare/v0.48.0...v0.49.0) (2026-12-03)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.48.0](https://github.com/canonical/pragma-web/compare/v0.47.0...v0.48.0) (2026-12-02)

### Bug Fixes

* **dataviews-core:** unbreak the main branch gates ([#1789](https://github.com/canonical/pragma-web/issues/1789)) ([708aa54](https://github.com/canonical/pragma-web/commit/708aa54a30e5acd433a8b238881c88ac2a2f465f))
* **deps:** bumps dependency graphql to v17 ([#1629](https://github.com/canonical/pragma-web/issues/1629)) ([9c54ab2](https://github.com/canonical/pragma-web/commit/9c54ab21053ab3f60d9618d2f858f3800b928e32))
* **deps:** bumps dependency jsdom to v31 ([#1631](https://github.com/canonical/pragma-web/issues/1631)) ([2a84551](https://github.com/canonical/pragma-web/commit/2a8455140e4c039b6a8e806bc0ac78d0f6aa4183))
* **pragma-docs:** fail release builds without VITE_GRAPHQL_URL ([#1745](https://github.com/canonical/pragma-web/issues/1745)) ([d8a553a](https://github.com/canonical/pragma-web/commit/d8a553a0d05fc011b8b5f5fc511752df9eb9c7da))


# [0.47.0](https://github.com/canonical/pragma-web/compare/v0.46.0...v0.47.0) (2026-11-14)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.46.0](https://github.com/canonical/pragma-web/compare/v0.45.0...v0.46.0) (2026-11-13)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.45.0](https://github.com/canonical/pragma-web/compare/v0.44.1...v0.45.0) (2026-10-23)

**Note:** Version bump only for package @canonical/pragma-docs





## [0.44.1](https://github.com/canonical/pragma-web/compare/v0.44.0...v0.44.1) (2026-10-08)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.44.0](https://github.com/canonical/pragma-web/compare/v0.43.0...v0.44.0) (2026-10-05)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.43.0](https://github.com/canonical/pragma-web/compare/v0.42.0...v0.43.0) (2026-09-30)

* chore(monorepo)!: consume the core packages from npm (#1388) ([86e48a4](https://github.com/canonical/pragma-web/commit/86e48a4f166821f8a2d5352314ac65ba94ff2846)), closes [#1388](https://github.com/canonical/pragma-web/issues/1388)

### Bug Fixes

* **apps:** load the design system's CSS before the app ([#1393](https://github.com/canonical/pragma-web/issues/1393)) ([06a9c6f](https://github.com/canonical/pragma-web/commit/06a9c6f16891a0bb71584b52532e8b4d9cc58e4a))

### BREAKING CHANGES

* the core packages are no longer workspace members;
  local changes to them are made in canonical/pragma-core.

  * ci: drop the embedded-pack refresh and the dead Chromatic path filters

  The version action refreshed the pragma CLI's embedded pack, which no longer lives here; the step, its script, its token input and tag.yml's PACKS_READ_TOKEN go. The Chromatic workflows watched packages/utils and packages/tokens, neither of which exists in this repository any more.

  * chore(monorepo): name canonical/pragma-web in the implementation graph

  ds.config.json's repository is stamped into every source link the collector writes; data/ is regenerated with it.

  * chore(monorepo): take the Renovate preset and the Biome config's owners from pragma-core

  renovate.json extends the preset published from canonical/pragma-core. The /configs/biome/ ownership line moves with the folder.

  * docs: point the toolchain references at canonical/pragma-core

  README, AGENTS.md and docs/ describe this repository without the toolchain packages; links into the deleted folders point at canonical/pragma-core, CONSTITUTION.md becomes a link to its one copy there, the publishing guides name canonical/pragma-web as the trusted-publisher repository, and the CLI's perf-budget notes leave with the CLI.

  * test(prism-pragma-provider): check the live emission against the contract

  The compiler-goldens gate left with the compiler. The provider already boots the pinned @canonical/ke-graphql over its hermetic corpus, so it checks that emission against the contract; a compiler bump that breaks conformance is red on the bump. The contract README names this as the gate against a real emission.

  * docs: correct the references the toolchain move left stale

  The storybook hub's CLI page no longer claims a workspace pragma binary; AGENTS.md's scope examples and package count, the adding-a-package example pins and tool-package section, the constitution link and the provider READMEs' links to canonical/pragma-core.

  * docs: tighten the conformance-gate notes and two stale examples

  The provider README names its live contract check, the contract README says it runs over the test corpus and keeps its wrap, AGENTS.md drops the last CLI scope example, and the no-magic link carries its anchor.

  * chore(deps): pin the core packages to their 0.43.0-experimental releases

  Each core package takes its own experimental release from the registry: biome-config, typescript-config, webarchitect, ke and ke-graphql at 0.43.0-experimental.0; utils, design-tokens and design-system at 0.43.0-experimental.1.

  * chore(monorepo): name canonical/pragma-web as the repository

  npm refuses a trusted-publisher publish whose repository.url names a different repository, so every manifest's repository, bugs and homepage, and ds.config.json's repository (stamped into the implementation graph's source links, regenerated here), name canonical/pragma-web, as do the clone instructions and the trusted-publisher setup in the docs. tag.yml refuses to run from any other repository, so a release dispatched before the rename stops before anything is versioned or tagged.

  * fix(styles-debug): accept any 0.x design-tokens as the optional peer

  An exact peer makes npm refuse styles-debug next to any other design-tokens release; its stylesheet only reads token custom properties, which 0.10.0 and 0.43.0 ship identically. The range matches the repository's other peers.

  * fix(svelte-ds-app-launchpad): depend on design-tokens at runtime

  The published styles.css imports @canonical/design-tokens' stylesheets, so it is a dependency, not a devDependency.

  * docs: say how to get the pragma CLI and where the core pins come from

  The CLI is no longer a workspace member, so the README's prerequisites name @canonical/pragma-cli and how to install it, and the adding-a-package guide installs it before pragma create package and says to copy the core pins from a sibling manifest. The ranges test's historical comment says the package it describes has left.

  * ci: drop the repository guard from the release workflow

  * chore(deps): pin the core packages to 0.43.0

  pragma-core's first stable release: biome-config, typescript-config, webarchitect, utils, ke, ke-graphql, design-tokens and design-system move from their 0.43.0-experimental builds to 0.43.0.


# [0.42.0](https://github.com/canonical/pragma/compare/v0.41.0...v0.42.0) (2026-09-28)

* chore(monorepo)!: move to TypeScript 7 (#1374) ([713d307](https://github.com/canonical/pragma/commit/713d3071d3980539a849ea95823736e8b343a1b1)), closes [#1374](https://github.com/canonical/pragma/issues/1374) [#lib](https://github.com/canonical/pragma/issues/lib) [#domains](https://github.com/canonical/pragma/issues/domains) [#i18n](https://github.com/canonical/pragma/issues/i18n) [#relay](https://github.com/canonical/pragma/issues/relay) [#styles](https://github.com/canonical/pragma/issues/styles)
* feat(summon-application,pragma-cli)!: replace the route generator with a page generator (#1373) ([02ee6cd](https://github.com/canonical/pragma/commit/02ee6cd62835aa8b036e749b2dfcf71f07782b60)), closes [#1373](https://github.com/canonical/pragma/issues/1373)

### BREAKING CHANGES

* the `route` generator is removed. Use
  `summon page <domain>/<name>` and add the printed import and route entry
  to the domain's routes.ts by hand.

  * docs(summon-application): document the page generator in place of the route generator

  The package README documents `summon page`, including the routing
  examples it prints. The conventions, the scaffolded app's README, the
  repository README and the router middleware cookbook name the page
  generator where they named the route generator.

  * fix(summon-application): make the page path a required answer

  The page generator's names come only from its argument. A default
  "example/page" would let a run with --yes, or a tool call with no
  arguments, pick a domain and page name nobody gave, so the prompt has no
  default and a missing path is refused.

  * fix(summon-application): refuse a page path with a leading slash

  "/invoices/detail" reads as a url or an absolute path, and the page path
  is neither: it is two name segments. Refusing it, instead of silently
  stripping the slash, also keeps the page path prompt in line with the
  other positional path prompts, which reject absolute paths.

  * fix(summon-core): let a generator guard on a file that must already exist

  Before running a generator, execute builds it once without touching the
  disk to list its effects for the outcome summary. That walk cannot see
  the host, so every existence check in it answers "absent", and a
  generator that adds to existing code (one that refuses unless the folder
  it adds to is there) failed in that walk however the host looked: it could
  never run from either CLI.

  When the plain walk fails, the summary walk is now repeated letting each
  existence check take the other answer where the first led to a failure,
  which is the plan of the run in which the guards pass. The real run that
  follows still enforces every guard against the host, with the guard's own
  message.

  * fix(summon-application): report a missing domain or a taken page name as an invalid answer

  The page generator's refusals are the answer's fault: the domain it names
  does not exist, or the page name is already taken. They now carry summon's
  invalid-answer code, so a host reports them as a usage error rather than
  as an internal error to file a bug about.

  * fix(summon-application): name no command in the missing-domain refusal

  The page generator runs under more than one CLI, so its refusal and its
  help text no longer tell the user to run a command the invoking CLI may
  not have; they say the domain must be created first.

  * feat(pragma-cli): add create page

  `pragma create page <domain>/<name>` (MCP tool `create_page`) runs the
  application generator package's page generator, like the other create
* the shared TypeScript configs, storybook-config,
  vitest-config-react and styles-typography no longer accept TypeScript 5 as
  a peer, and the tsconfig presets no longer set or expect baseUrl.

  * chore(configs): keep TypeScript 5.9 and 6 in the typescript peer ranges

  The shared configs, the Storybook config, the Vitest React config and
  @canonical/typography now accept TypeScript ^5.9.3 || ^6.0.0 || ^7.0.0,
  so consumers still on 5.9 or 6 are not pushed off by this upgrade. The
  Svelte config keeps ^5.9.3 || ^6.0.0, because its consumers compile
  declarations with TypeScript 6.

  * chore(boilerplate-vite,summon-application): drop the tsconfig paths for # imports


# [0.41.0](https://github.com/canonical/pragma/compare/v0.40.0...v0.41.0) (2026-09-25)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.40.0](https://github.com/canonical/pragma/compare/v0.39.0...v0.40.0) (2026-09-20)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.39.0](https://github.com/canonical/pragma/compare/v0.38.0...v0.39.0) (2026-09-18)

**Note:** Version bump only for package @canonical/pragma-docs





# [0.38.0](https://github.com/canonical/pragma/compare/v0.37.0...v0.38.0) (2026-09-16)

* feat(react-head)!: render head tags so server rendering emits them (#1192) ([76ac99d](https://github.com/canonical/pragma/commit/76ac99dde1d80790d8ac518c485548831a69c26a)), closes [#1192](https://github.com/canonical/pragma/issues/1192)

### Features

* **pragma-docs:** add the documentation site ([#1112](https://github.com/canonical/pragma/issues/1112)) ([25bb918](https://github.com/canonical/pragma/commit/25bb91878979f029c7784fb79036d6d5265cf0b9))
* **prism-pragma-provider:** compile pragma's TTL corpus into a schema ([#1110](https://github.com/canonical/pragma/issues/1110)) ([2137b6b](https://github.com/canonical/pragma/commit/2137b6b8b9df5a0aa049a0de85750f71d3a00304))
* **react-hooks:** add usePreferredShortcuts, a switch for single-key shortcuts ([#1265](https://github.com/canonical/pragma/issues/1265)) ([b4b1b1f](https://github.com/canonical/pragma/commit/b4b1b1f9718fb20c97ec4d59225fac3244dc4b93))

### BREAKING CHANGES

* `useHead`, `createHeadCollector`, `HeadTags` and
  `HeadCollector` are gone, and `HeadProvider` no longer takes a `collector`.
  `HeadMeta` and `HeadLink` survive as the elements own props rather than
  hand-written attribute lists, so a page can declare the preload, icon and
  hreflang links the old shapes rejected.
  Replace a `useHead({ title, meta, link })` call with a `<Head title meta link />`
  element rendered by the page, and move any per-page title suffix into the root
  `<HeadProvider titleTemplate={…}>`. A `deps` array has no successor and needs
