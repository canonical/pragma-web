import type { Scene } from "@canonical/motion-control/cast";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { MotionScene, type UseMotionOptions } from "../../index.js";
import "./tour.css";

/** What the tour is given: a clip, its frames, whether it is open, and how to close it. */
interface TourExampleProps extends UseMotionOptions {
  /** The clip to play. Its chapters are the parts of the tour. */
  scene: Scene;
  /** Whether the tour is open. */
  open: boolean;
  /** Called when the reader closes the tour, by its button or by the Escape key. */
  onClose: () => void;
  /** The frames, each a `MotionScene.Frame`. */
  children: ReactNode;
}

const componentCssClassName = "mo-tour";

/**
 * One clip shown over the whole page, as a tour: the clip plays in a dialog, its chapters are listed beside it
 * with the one in view marked, and a key the clip presses is shown large, where a reader looks for what to do.
 *
 * It is an example of composing `MotionScene`, to copy and change, and not a component of the package.
 */
const TourExample = ({
  scene,
  open,
  onClose,
  profile,
  speeds,
  keys,
  practice,
  loop,
  autoPlay,
  lazy,
  reducedMotion,
  onStep,
  onEnd,
  children,
}: TourExampleProps) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [step, setStep] = useState(0);
  // A dialog opened as a modal is over everything and keeps the focus inside; the attribute alone does neither.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (open && !dialog.open) dialog.showModal?.();
    if (!open && dialog.open) dialog.close?.();
  }, [open]);
  const chapters = scene.steps.flatMap((one, index) =>
    one.chapter ? [{ name: one.chapter, index }] : [],
  );
  const current = chapters.findLast((chapter) => chapter.index <= step);
  // The key the step in view presses, if it presses one.
  const now = scene.steps[step];
  const pressed = now && "do" in now && now.do === "key" ? now : undefined;
  return (
    <dialog
      ref={dialogRef}
      className={componentCssClassName}
      aria-label={scene.title}
      onClose={onClose}
    >
      {open && (
        <div className="mo-tour-body">
          <div className="mo-tour-side">
            <ol className="mo-tour-chapters">
              {chapters.map((chapter) => (
                <li
                  key={chapter.index}
                  aria-current={chapter === current ? "step" : undefined}
                >
                  {chapter.name}
                </li>
              ))}
            </ol>
            {pressed && (
              <p className="mo-tour-key">
                <kbd>{pressed.k}</kbd>
                <span>{pressed.say}</span>
              </p>
            )}
            <button type="button" className="mo-tour-close" onClick={onClose}>
              Close
            </button>
          </div>
          <MotionScene
            scene={scene}
            profile={profile}
            speeds={speeds}
            keys={keys}
            practice={practice}
            loop={loop}
            autoPlay={autoPlay}
            lazy={lazy}
            reducedMotion={reducedMotion}
            onEnd={onEnd}
            onStep={(index) => {
              setStep(index);
              onStep?.(index);
            }}
          >
            {children}
          </MotionScene>
        </div>
      )}
    </dialog>
  );
};

export default TourExample;
