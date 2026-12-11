/**
 * React components that play motion scenes over an application's own components.
 *
 * `MotionScene` plays a scene in the page, `MotionHint` a small scene beside the thing it explains, and
 * `MotionSlide` a scene on a slide of a deck, at the slide's full size. `useMotion` is what they are made of, for
 * a figure of another shape. A scene's menu exports it on a slide, as a video or a GIF. `MotionProvider` sets what
 * the scenes below it take when they leave it out, and hands each of them, as it plays, to a tool beside the page.
 *
 * The stylesheet of `@canonical/motion-control` and this package's own are needed once in the application:
 * `import "@canonical/motion-control/style.css"; import "@canonical/react-motion-control/style.css";`
 *
 * @module
 */

export type {
  UseMotionOptions,
  UseMotionProps,
  UseMotionResult,
} from "./hooks/index.js";
export { useMotion } from "./hooks/index.js";
export type { MotionHintProps } from "./MotionHint/index.js";
export { MotionHint } from "./MotionHint/index.js";
export type { MotionProviderProps } from "./MotionProvider/index.js";
export { MotionProvider } from "./MotionProvider/index.js";
export type { FrameProps, MotionSceneProps } from "./MotionScene/index.js";
export { MotionScene } from "./MotionScene/index.js";
export type { MotionSlideProps } from "./MotionSlide/index.js";
export { MotionSlide } from "./MotionSlide/index.js";
