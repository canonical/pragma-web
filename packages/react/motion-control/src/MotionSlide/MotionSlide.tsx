import { fitSlide, type Shown } from "@canonical/motion-control/dom";
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { MotionScene } from "../MotionScene/index.js";
import type { MotionSlideProps } from "./types.js";

const componentCssClassName = "mo-slide";

/** A framed slide shows the figure with its title and caption, and without its controls or its menu. */
const FRAMED: Shown = { title: { menu: false }, timeline: false };
/** A bare slide shows the screen alone. */
const BARE: Shown = { title: false, caption: false, timeline: false };

/**
 * A scene on a slide of a deck: the slide at its full size, a title over the scene and a caption under it, and
 * the scene centred and scaled to fill what is left, whole. Framed, it is the whole figure; bare, the screen
 * alone, with the symbols over it.
 *
 * The layout is that of a slide the recorders of `@canonical/motion-control` write to a file, so what shows here is what a
 * video or a GIF of it shows. A slide is drawn at its full size; a page that shows it smaller scales what holds
 * it.
 *
 * `import { MotionSlide } from "@canonical/react-motion-control";`
 */
const MotionSlide = ({
  scene,
  width = 3840,
  height = 2400,
  mode = "framed",
  title,
  caption,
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
  style,
  children,
  ...rest
}: MotionSlideProps) => {
  const fitRef = useRef<HTMLDivElement | null>(null);
  const [natural, setNatural] = useState({ width: 0, height: 0 });
  // The scene's own size is only known once it is laid out, and again once the page's fonts have come.
  useLayoutEffect(() => {
    const fit = fitRef.current as HTMLDivElement;
    const measure = (): void =>
      setNatural({ width: fit.offsetWidth, height: fit.offsetHeight });
    measure();
    void document.fonts?.ready.then(measure);
  }, []);
  const { scale, unit } = fitSlide({ width, height, title, caption }, natural);
  return (
    <div
      className={[componentCssClassName, `mo-slide-${mode}`, className]
        .filter(Boolean)
        .join(" ")}
      style={
        {
          width,
          height,
          "--mo-slide-unit": `${unit}px`,
          ...style,
        } as CSSProperties
      }
      {...rest}
    >
      {title && <p className="mo-slide-title">{title}</p>}
      <div className="mo-slide-stage">
        <div
          className="mo-slide-fit"
          ref={fitRef}
          style={{ transform: `scale(${scale})` }}
        >
          <MotionScene
            scene={scene}
            show={mode === "bare" ? BARE : FRAMED}
            profile={profile}
            speeds={speeds}
            keys={keys}
            outline={outline}
            practice={practice}
            loop={loop}
            autoPlay={autoPlay}
            lazy={lazy}
            reducedMotion={reducedMotion}
            onStep={onStep}
            onEnd={onEnd}
          >
            {children}
          </MotionScene>
        </div>
      </div>
      {caption && <p className="mo-slide-caption">{caption}</p>}
    </div>
  );
};

export default MotionSlide;
