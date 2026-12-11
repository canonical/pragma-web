import {
  assertPresent,
  listHidden,
  type RecordOptions,
  recordGif,
  recordVideo,
  saveFile,
} from "@canonical/motion-control/dom";
import { useContext, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useMotion } from "../hooks/index.js";
import ProviderContext from "../MotionProvider/Context.js";
import Context from "./Context.js";
import {
  Controls,
  ExportSlide,
  Frame,
  type SlideExport,
  Title,
} from "./common/index.js";
import type { MotionSceneProps } from "./types.js";

const componentCssClassName = "motion-figure";

/**
 * Plays a scene over the application's own components, in the page: a screen that shows one frame at a time,
 * the symbol of each interaction drawn over it, and a panel that names what is in view and holds the controls.
 *
 * The frames are its children, each a `MotionScene.Frame`. They are living React: a frame renders the real
 * component with the props and the data of one state, so a clip looks like the product and changes with it.
 *
 * `import { MotionScene } from "@canonical/react-motion-control";`
 */
const MotionScene = ({
  scene,
  titlePlace = "above",
  show,
  profile,
  speeds,
  keys,
  outline,
  practice,
  loop,
  autoPlay,
  lazy,
  reducedMotion,
  onStep,
  onEnd,
  className,
  children,
  ...rest
}: MotionSceneProps) => {
  const figureRef = useRef<HTMLElement | null>(null);
  // What a provider round the scene shows when the scene leaves it out, and what one that forces it hides.
  const { show: shownByDefault, forced } = useContext(ProviderContext);
  const hidden = new Set([
    ...listHidden(show ?? shownByDefault),
    ...listHidden(forced.show),
  ]);
  const motion = useMotion(scene, {
    profile,
    speeds,
    keys,
    outline,
    practice,
    loop,
    autoPlay,
    lazy,
    reducedMotion,
    onStep,
    onEnd,
  });
  const sceneFrames = useMemo(
    () => ({
      current: motion.frame,
      used: new Set(
        scene.steps.flatMap((step) => ("frame" in step ? [step.frame] : [])),
      ),
    }),
    [motion.frame, scene],
  );
  const { words } = motion.profile;
  const strip = motion.moment?.strip;
  const above = titlePlace !== "below";
  const waiting =
    motion.awaiting !== undefined && motion.awaiting === motion.position.index;
  const [exporting, setExporting] = useState(false);
  // A recording shows the scene moment by moment and draws the figure each time, so each moment has to be on
  // the page before the next line runs. The scene is left where it was.
  const record = async (
    format: SlideExport["format"],
    options: RecordOptions,
  ): Promise<void> => {
    const figure = assertPresent(figureRef.current, "the figure");
    const timeline = assertPresent(motion.timeline, "the scene's timeline");
    const before = assertPresent(motion.moment, "the moment in view").time;
    motion.pause();
    try {
      const recordFile = format === "mp4" ? recordVideo : recordGif;
      const bytes = await recordFile(
        {
          root: figure,
          total: timeline.total,
          poseAt: (time) => flushSync(() => motion.seek(time)),
          loop: motion.loop,
        },
        options,
      );
      saveFile(
        bytes,
        `${scene.id}.${format}`,
        format === "mp4" ? "video/mp4" : "image/gif",
      );
    } finally {
      motion.seek(before);
    }
  };
  const title = (
    <Title
      scene={scene}
      words={words}
      onSave={(onProgress) => record("gif", { onProgress })}
      onExportSlide={() => setExporting(true)}
      loop={motion.loop}
      onLoop={motion.setLoop}
    />
  );
  return (
    <figure
      ref={figureRef}
      id={scene.id}
      className={[
        componentCssClassName,
        `mo-${scene.device ?? "phone"}`,
        scene.clip && "mo-clip",
        above && "mo-title-above",
        ...hidden,
        motion.awaiting !== undefined && "mo-awaiting",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {above && <div className="mo-meta mo-top">{title}</div>}
      <div className="mo-stage">
        {/* A press on the frame is the reader doing a step that waits for them. */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: the press is on the frame's own controls, and is only listened to here. */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: a key press on a control of the frame arrives as a click. */}
        <div
          className="mo-screen mo-live"
          ref={motion.screenRef}
          onClick={(event) => motion.press(event.target as Element)}
        >
          <Context value={sceneFrames}>{children}</Context>
        </div>
        <div className="mo-layer" ref={motion.layerRef} />
      </div>
      {exporting && (
        <ExportSlide
          scene={scene}
          onClose={() => setExporting(false)}
          onExport={({ format, slide, speed, fps }, onProgress) =>
            record(format, { slide, speed, fps, onProgress })
          }
        />
      )}
      <figcaption className="mo-meta">
        {!above && (
          <>
            {title}
            <i className="mo-rule" />
          </>
        )}
        <span className="mo-code">{strip?.code}</span>
        <span className="mo-frame">
          <span className="mo-name">{strip?.name}</span>
          <span className="mo-pat" style={{ opacity: strip?.patternOpacity }}>
            {waiting ? `${words.turn} · ${strip?.pattern}` : strip?.pattern}
          </span>
        </span>
        <span className="mo-count">{strip?.count}</span>
        <span className="mo-say">{strip?.say}</span>
        <i className="mo-rule mo-foot" />
        <Controls motion={motion} words={words} />
      </figcaption>
    </figure>
  );
};

MotionScene.Frame = Frame;

export default MotionScene;
