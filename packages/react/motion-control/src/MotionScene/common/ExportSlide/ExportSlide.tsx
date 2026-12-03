import { type FormEvent, useState } from "react";
import { DEFAULT_FPS, SLIDE_SIZES } from "./constants.js";
import type { ExportSlideProps, SlideExport } from "./types.js";

const componentCssClassName = "mo-export";

/**
 * A form that exports a scene on a slide: the slide's size, typed in or chosen from the usual ones, whether it
 * shows the whole figure or the screen alone, its title and caption, how fast the scene plays, and whether the
 * file is a video or a GIF. While the scene records, the form says how far it is.
 */
const ExportSlide = ({ scene, onClose, onExport }: ExportSlideProps) => {
  const [width, setWidth] = useState<number>(SLIDE_SIZES[0].width);
  const [height, setHeight] = useState<number>(SLIDE_SIZES[0].height);
  const [mode, setMode] = useState<"framed" | "bare">("framed");
  const [title, setTitle] = useState(scene.title);
  const [caption, setCaption] = useState("");
  const [speed, setSpeed] = useState(1);
  const [format, setFormat] = useState<SlideExport["format"]>("mp4");
  // Left empty, the pictures per second follow the file: smooth for a video, small for a GIF.
  const [fps, setFps] = useState("");
  const [done, setDone] = useState<number>();
  const [failure, setFailure] = useState<string>();
  const size = SLIDE_SIZES.find(
    (one) => one.width === width && one.height === height,
  );
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    setFailure(undefined);
    setDone(0);
    void onExport(
      {
        slide: {
          width,
          height,
          mode,
          ...(title ? { title } : {}),
          ...(caption ? { caption } : {}),
        },
        speed,
        format,
        fps: fps === "" ? DEFAULT_FPS[format] : Number(fps),
      },
      setDone,
    ).then(
      () => onClose(),
      (error: unknown) => {
        setDone(undefined);
        setFailure(error instanceof Error ? error.message : String(error));
      },
    );
  };
  const recording = done !== undefined;
  return (
    <dialog className={componentCssClassName} open aria-label="Export slide">
      <form onSubmit={submit}>
        <fieldset disabled={recording}>
          <legend>Export slide</legend>
          <label>
            Size
            <select
              value={size?.name ?? ""}
              onChange={(event) => {
                const chosen = SLIDE_SIZES.find(
                  (one) => one.name === event.target.value,
                );
                if (chosen) {
                  setWidth(chosen.width);
                  setHeight(chosen.height);
                }
              }}
            >
              {SLIDE_SIZES.map((one) => (
                <option key={one.name} value={one.name}>
                  {`${one.name} · ${one.width} × ${one.height}`}
                </option>
              ))}
              <option value="">Other</option>
            </select>
          </label>
          <label>
            Width
            <input
              type="number"
              min={2}
              step={2}
              value={width}
              onChange={(event) => setWidth(Number(event.target.value))}
            />
          </label>
          <label>
            Height
            <input
              type="number"
              min={2}
              step={2}
              value={height}
              onChange={(event) => setHeight(Number(event.target.value))}
            />
          </label>
          <label>
            Shows
            <select
              value={mode}
              onChange={(event) =>
                setMode(event.target.value as "framed" | "bare")
              }
            >
              <option value="framed">The whole figure</option>
              <option value="bare">The screen alone</option>
            </select>
          </label>
          <label>
            Title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label>
            Caption
            <input
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
            />
          </label>
          <label>
            Speed
            <input
              type="number"
              min={0.25}
              step={0.25}
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
          </label>
          <label>
            File
            <select
              value={format}
              onChange={(event) =>
                setFormat(event.target.value as SlideExport["format"])
              }
            >
              <option value="mp4">Video, MP4</option>
              <option value="gif">Animated GIF</option>
            </select>
          </label>
          <label>
            Pictures a second
            <input
              type="number"
              min={1}
              max={60}
              placeholder={String(DEFAULT_FPS[format])}
              value={fps}
              onChange={(event) => setFps(event.target.value)}
            />
          </label>
        </fieldset>
        <p className="mo-export-state" role="status">
          {recording
            ? `Recording · ${Math.round(done * 100)}%`
            : (failure ?? "")}
        </p>
        <div className="mo-export-actions">
          <button type="button" onClick={onClose} disabled={recording}>
            Cancel
          </button>
          <button type="submit" disabled={recording}>
            Export
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default ExportSlide;
