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
 * @returns The render, the scene as `useMotion` last played it by the scene's id, and the id each use of a
 * scene goes by.
 */
export default function renderScenes(...scenes: Scene[]) {
  const played = new Map<string, { id: string; motion: UseMotionResult }>();
  const rendered = render(
    <MotionProvider
      lazy={false}
      onMotion={(id, scene, motion) => {
        if (motion) played.set(scene.id, { id, motion });
      }}
    >
      {scenes.map((scene) => (
        <MotionScene key={scene.id} scene={scene} autoPlay={false}>
          {frames}
        </MotionScene>
      ))}
    </MotionProvider>,
  );
  const find = (sceneId: string) => {
    const found = played.get(sceneId);
    if (found === undefined) throw new Error(`${sceneId} has not played`);
    return found;
  };
  return {
    ...rendered,
    findMotion: (sceneId: string): UseMotionResult => find(sceneId).motion,
    findId: (sceneId: string): string => find(sceneId).id,
  };
}
