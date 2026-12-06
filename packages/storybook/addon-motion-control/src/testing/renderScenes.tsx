import type { Scene } from "@canonical/motion-control/cast";
import {
  MotionProvider,
  MotionScene,
  type UseMotionResult,
} from "@canonical/react-motion-control";
import { render } from "@testing-library/react";
import { frames } from "./fixtures.js";

/**
 * Plays scenes over the settings screen, drawn at once and still, and keeps what each last said of itself.
 *
 * @param scenes - The scenes to play.
 * @returns The render, and the scene as `useMotion` last played it, by its id.
 */
export default function renderScenes(...scenes: Scene[]) {
  const played = new Map<string, UseMotionResult>();
  const rendered = render(
    <MotionProvider
      lazy={false}
      onMotion={(scene, motion) => played.set(scene.id, motion)}
    >
      {scenes.map((scene) => (
        <MotionScene key={scene.id} scene={scene} autoPlay={false}>
          {frames}
        </MotionScene>
      ))}
    </MotionProvider>,
  );
  const findMotion = (id: string): UseMotionResult => {
    const motion = played.get(id);
    if (motion === undefined) throw new Error(`${id} has not played`);
    return motion;
  };
  return { ...rendered, findMotion };
}
