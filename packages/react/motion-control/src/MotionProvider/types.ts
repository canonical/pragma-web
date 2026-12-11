import type { Scene } from "@canonical/motion-control/cast";
import type { Shown } from "@canonical/motion-control/dom";
import type { ReactNode } from "react";
import type { UseMotionResult } from "../hooks/index.js";

/** The settings a provider hands to every scene below it. */
interface MotionSettings {
  /** Whether a scene plays as cuts for a reader who asked for reduced motion. */
  reducedMotion?: boolean;
  /** Whether a scene works only near the viewport. */
  lazy?: boolean;
  /**
   * Whether a scene starts playing by itself. Forced off, no scene below starts its clock until it is told to
   * play, as a tool that shows each scene at one fixed moment needs.
   */
  autoPlay?: boolean;
  /**
   * What a `MotionScene` shows beside its screen, as its `show` prop says: for a scene that leaves `show` out.
   * Forced, every part it hides is hidden whatever the scene says, and the rest shows as the scene says.
   */
  show?: Shown;
}

/** Called with a scene below a provider and how it plays, or with `null` once the scene is gone. */
type MotionListener = (
  id: string,
  scene: Scene,
  motion: UseMotionResult | null,
) => void;

/** The value of the provider's context, as every scene below it reads it. */
export interface ContextOptions extends MotionSettings {
  /** The settings that win over a scene's own props, as a tool beside the page sets them. */
  forced: MotionSettings;
  /** Tells this provider, then every provider round it, how a scene plays, or that it is gone. */
  dispatch: MotionListener;
}

/**
 * Props for `MotionProvider`.
 *
 * Exempt from the native-prop extension convention: `MotionProvider` renders a context provider and no DOM
 * element, so it has no root tag whose native props these could extend.
 */
export interface MotionProviderProps extends MotionSettings {
  /** The part of the page whose scenes take the defaults. */
  children: ReactNode;
  /**
   * Whether `reducedMotion`, `lazy`, `autoPlay` and `show`, where set here, win over a scene's own props, as a
   * tool beside the page needs to show every scene one way. Off when left out: a scene's own props win. Under several providers
   * that force a setting, the outermost one's wins, so a tool round the page beats a provider inside it.
   */
  force?: boolean;
  /**
   * Called with each scene below and how it plays: once it is laid out in time, again whenever it moves on,
   * starts, stops, changes speed or changes whether it loops, and with `null` once it is gone. `id` names the
   * scene where it is used, so two uses of one cast are two scenes. What it is handed moves the scene: play,
   * pause, seek, stepKeyframe, cycleSpeed and setLoop. A provider round this one is told too, after it.
   */
  onMotion?: MotionListener;
}
