# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [0.54.0](https://github.com/canonical/pragma-web/compare/v0.53.0...v0.54.0) (2026-12-22)

**Note:** Version bump only for package @canonical/react-motion-control





# [0.53.0](https://github.com/canonical/pragma-web/compare/v0.53.0-experimental.0...v0.53.0) (2026-12-20)

**Note:** Version bump only for package @canonical/react-motion-control





# [0.53.0-experimental.0](https://github.com/canonical/pragma-web/compare/v0.52.0...v0.53.0-experimental.0) (2026-12-20)

### Features

* **storybook-addon-motion-control,react-motion-control:** holds a story's scenes at a fixed pose ([#1878](https://github.com/canonical/pragma-web/issues/1878)) ([5556c2c](https://github.com/canonical/pragma-web/commit/5556c2c04cab21f27e02d52c593f237b2af34f1d))


# [0.52.0](https://github.com/canonical/pragma-web/compare/v0.51.0...v0.52.0) (2026-12-17)

### Bug Fixes

* **monorepo:** stops publishing source maps without their sources ([#1643](https://github.com/canonical/pragma-web/issues/1643)) ([247664f](https://github.com/canonical/pragma-web/commit/247664f57cc2564d278b3ea8e9330c69b21dfa67))


# [0.51.0](https://github.com/canonical/pragma-web/compare/v0.50.0...v0.51.0) (2026-12-06)

* feat(motion-control,react-motion-control)!: plays only near the viewport, as cuts under reduced motion, and lets a frame skip the cut (#1869) ([c8fd01c](https://github.com/canonical/pragma-web/commit/c8fd01c3d1628d66230801cfb4b45312faf1008f)), closes [#1869](https://github.com/canonical/pragma-web/issues/1869)

### Features

* **react-motion-control,storybook-addon-motion-control:** adds a Storybook addon that plays, steps, scrubs, lints and records motion scenes ([#1873](https://github.com/canonical/pragma-web/issues/1873)) ([921bd72](https://github.com/canonical/pragma-web/commit/921bd7244e03ce9b21695eacbec3fc8aaa48c301))

### BREAKING CHANGES

* under prefers-reduced-motion: reduce, mountScenes now
  starts scenes by itself, shown as cuts. Pass
* with lazy left on, a figure is not fitted or posed until
  it comes near the viewport, and a scene the reader paused no longer
  starts again when it comes back into view. Mount with lazy: false to
  draw every figure at once.

  * feat(react-motion-control)!: works only near the viewport, and plays as cuts under reduced motion

  useMotion, MotionScene, MotionHint and MotionSlide take two new options,
  with the same meaning as in @canonical/motion-control:

  - lazy, on by default: a scene is described and drawn once its screen
    comes near the viewport, and its clock runs only while it is in view,
    pausing when it leaves and going on from where it was when it comes
    back. A scene the reader paused stays paused. Off, or where the browser
    has no IntersectionObserver, the scene is drawn at once and, unless
    autoPlay is off, plays at once.
  - reducedMotion: every step is shown as a cut to its end state. It
    follows the reader's prefers-reduced-motion when left out, and the
    scene still plays for such a reader.

  The package's own stories pass lazy: false, so a snapshot or a docs page
  never shows a scene waiting to come near the viewport, and a new story
  shows a clip as a reader who asked for reduced motion sees it.
* with lazy left on, a scene is not drawn until its screen
  comes near the viewport, so a test environment whose IntersectionObserver
  never reports, such as happy-dom, shows it undrawn; pass lazy={false}
  there. Under prefers-reduced-motion: reduce, scenes now start by
  themselves, shown as cuts.


# [0.50.0](https://github.com/canonical/pragma-web/compare/v0.49.0...v0.50.0) (2026-12-05)

**Note:** Version bump only for package @canonical/react-motion-control





# [0.49.0](https://github.com/canonical/pragma-web/compare/v0.48.0...v0.49.0) (2026-12-03)

**Note:** Version bump only for package @canonical/react-motion-control





# [0.48.0](https://github.com/canonical/pragma-web/compare/v0.47.0...v0.48.0) (2026-12-02)

### Features

* **react-motion-control:** adds the react-motion-control package ([#1802](https://github.com/canonical/pragma-web/issues/1802)) ([564c8f4](https://github.com/canonical/pragma-web/commit/564c8f46e6587684c1015998088aec0cbb1a9a5b))
