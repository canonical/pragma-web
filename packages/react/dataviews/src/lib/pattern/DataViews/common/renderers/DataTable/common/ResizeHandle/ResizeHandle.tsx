import {
  assertInvariant,
  createColumnResize,
} from "@canonical/dataviews-core/bindings";
import {
  type ReactElement,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { MessagesContext } from "../../../../../../../common/index.js";
import {
  useDataViewsValue,
  useStableCallback,
} from "../../../../../../../hooks/index.js";
import { composeMessage } from "../../../../../../../utils/index.js";
import type { ResizeHandleProps } from "./types.js";

const componentCssClassName = "ds data-table-resize-handle";

/** What ends the wait for a consumed press's click: whatever comes next. */
const ENDS_OF_A_PRESS = ["pointerdown", "pointercancel", "keydown"] as const;

/**
 * The header cell a control sits in, whose direction and edges the column's
 * are; a handle with no cell around it is its own.
 */
const findCell = (control: HTMLElement): HTMLElement =>
  control.closest("th") ?? control;

/** Run something as the browser next draws; the answer calls it off. */
const requestFrame = (run: () => void): (() => void) => {
  const frame = requestAnimationFrame(run);
  return () => {
    cancelAnimationFrame(frame);
  };
};

/**
 * Whether a press is the primary pointer's main button: a secondary button,
 * or a second finger, neither resizes nor places anything.
 */
const isPrimaryPress = (event: PointerEvent | ReactPointerEvent): boolean =>
  event.isPrimary && event.button === 0;

/**
 * Swallow the click that follows a press already consumed, so the control
 * under it — a sort button — is not activated by the same press. The next
 * press of any kind, a cancelled pointer or a key ends the wait, so a press
 * that never clicks cannot take a later activation with it.
 *
 * @note Impure: listens on the window until whatever comes next.
 */
const swallowNextClick = (): void => {
  const swallow = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    release();
  };
  const release = (): void => {
    window.removeEventListener("click", swallow, true);
    for (const type of ENDS_OF_A_PRESS) {
      window.removeEventListener(type, release, true);
    }
  };
  window.addEventListener("click", swallow, true);
  for (const type of ENDS_OF_A_PRESS) {
    window.addEventListener(type, release, true);
  }
};

/**
 * Whether a press lands in the header row, or level with it inside the same
 * table: past the row's end, where the table leaves space a column may be
 * widened into.
 */
const isInHeaderRow = (
  row: Element,
  pressed: Node,
  clientY: number,
): boolean => {
  if (row.contains(pressed)) {
    return true;
  }
  const table = row.closest("table");
  const band = row.getBoundingClientRect();
  return (
    table !== null &&
    table.contains(pressed) &&
    clientY >= band.top &&
    clientY <= band.bottom
  );
};

/**
 * Scroll the table the control sits in — that one container, nothing above
 * it — just far enough that the control is inside the table's visible width.
 * A column widened past the container pushes its own edge out of view, and
 * the reader must never lose the edge they are moving.
 *
 * @note Impure: scrolls the table the control sits in.
 */
const reveal = (control: HTMLElement): void => {
  const table = control.closest("table");
  if (table === null) {
    return;
  }
  const edge = control.getBoundingClientRect();
  const start = table.getBoundingClientRect().left + table.clientLeft;
  const end = start + table.clientWidth;
  if (edge.right > end) {
    table.scrollLeft += edge.right - end;
  } else if (edge.left < start) {
    table.scrollLeft -= start - edge.left;
  }
};

/**
 * One column's resize handle. A drag, a press then a press, and the arrow
 * keys resize the column within its declared bounds, in its text direction.
 *
 * @implements ds:apps.subcomponent.data_table-resize_handle
 */
export default function ResizeHandle({
  interaction,
  columnId,
  name,
  width,
  min,
  max,
  labelledBy,
  announce,
  className,
  ...rest
}: ResizeHandleProps): ReactElement {
  const messages = useContext(MessagesContext);
  const strip = useRef<HTMLDivElement>(null);
  const readStrip = (): HTMLDivElement =>
    assertInvariant(strip.current, "a mounted resize handle");
  const hintId = useId();
  /** The hint while placing: where to press next, by the column's name. */
  const describePlacement = () =>
    composeMessage((place) => messages.columnEndPlacement(place(name)));

  // The width the column has now: a press placing the edge lands after
  // renders the arrow keys may have caused, so it must not read the width
  // placing began at.
  const liveWidth = useRef(width);
  useLayoutEffect(() => {
    liveWidth.current = width;
  });
  const read = useStableCallback(() => ({
    width: liveWidth.current,
    bounds: { min, max },
    direction:
      getComputedStyle(findCell(readStrip())).direction === "rtl"
        ? ("rtl" as const)
        : ("ltr" as const),
  }));
  const onPlacing = useStableCallback(() => {
    announce(describePlacement());
  });
  const resize = useMemo(
    () =>
      createColumnResize({
        column: columnId,
        interaction,
        read,
        onPlacing,
        requestFrame,
      }),
    [columnId, interaction, read, onPlacing],
  );
  useEffect(() => resize.cancel, [resize]);
  const mode = useDataViewsValue(resize.state);
  const placing = mode === "placing";

  // Whether this edge moved, until the render showing the move has brought
  // it into view. A drag in progress keeps it set.
  const hasMoved = useRef(false);
  useEffect(
    () =>
      interaction.state.subscribe(() => {
        const state = interaction.state.get();
        hasMoved.current ||=
          state.status === "resizing" && state.columnId === columnId;
      }),
    [interaction, columnId],
  );
  useLayoutEffect(() => {
    if (!hasMoved.current) return;
    hasMoved.current = resize.state.get() === "dragging";
    reveal(readStrip());
  });

  // A drag follows the pointer anywhere in the window.
  useEffect(() => {
    if (mode !== "dragging") return;
    const drag = new AbortController();
    const options = { signal: drag.signal };
    window.addEventListener(
      "pointermove",
      ({ clientX }) => resize.pointerMove(clientX),
      options,
    );
    window.addEventListener(
      "pointerup",
      ({ clientX }) => resize.pointerUp(clientX),
      options,
    );
    window.addEventListener("pointercancel", resize.cancel, options);
    return () => {
      drag.abort();
    };
  }, [mode, resize]);

  // While placing, the next primary press anywhere decides. Inside the
  // header row — or level with it in the table, past the row's end, where a
  // column can be widened into the space the table leaves — it moves the
  // edge to that point and is consumed; anywhere else it ends placing and
  // does its own job. The handle's own press is the handle's to end.
  useEffect(() => {
    if (mode !== "placing") return;
    const control = assertInvariant(strip.current, "a mounted resize handle");
    const cell = findCell(control);
    const row = cell.closest("tr");
    const placement = new AbortController();
    const { signal } = placement;
    const handlePress = (event: PointerEvent): void => {
      const pressed = event.target;
      if (
        !isPrimaryPress(event) ||
        (pressed instanceof Node && control.contains(pressed))
      ) {
        return;
      }
      if (
        row === null ||
        !(pressed instanceof Node) ||
        !isInHeaderRow(row, pressed, event.clientY)
      ) {
        resize.place(null);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      swallowNextClick();
      const { left, right } = cell.getBoundingClientRect();
      const isRightToLeft = getComputedStyle(cell).direction === "rtl";
      resize.place(
        isRightToLeft ? right - event.clientX : event.clientX - left,
      );
    };
    // Escape ends placing wherever focus is in the header cell: the sort
    // control or the menu trigger hears it as well as the handle.
    const handleKeyDown = ({ key, target }: KeyboardEvent): void => {
      if (key === "Escape" && target instanceof Node && cell.contains(target)) {
        resize.cancel();
      }
    };
    // Focus leaving the header cell ends placing, from whichever of its
    // controls it leaves; the window losing focus is not the reader leaving
    // the column.
    const handleFocusOut = ({ relatedTarget }: FocusEvent): void => {
      if (
        cell.ownerDocument.hasFocus() &&
        !(relatedTarget instanceof Node && cell.contains(relatedTarget))
      ) {
        resize.cancel();
      }
    };
    window.addEventListener("pointerdown", handlePress, {
      capture: true,
      signal,
    });
    window.addEventListener("keydown", handleKeyDown, {
      capture: true,
      signal,
    });
    cell.addEventListener("focusout", handleFocusOut, { signal });
    return () => {
      placement.abort();
    };
  }, [mode, resize]);

  return (
    <div
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      data-mode={placing ? "placing" : undefined}
    >
      {/* A separator with a value is the resizer's role; it takes its name
          from the header cell it sits in rather than repeating the column's
          name. */}
      {/* biome-ignore lint/a11y/useSemanticElements: <hr>, the semantic separator, cannot carry the resizer's focus, keyboard handlers or aria-valuenow */}
      <div
        ref={strip}
        role="separator"
        className="strip"
        tabIndex={0}
        aria-orientation="vertical"
        aria-labelledby={labelledBy}
        aria-describedby={placing ? hintId : undefined}
        aria-valuenow={Math.round(width)}
        aria-valuemin={min}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuetext={messages.columnWidth(Math.round(width))}
        onPointerDown={(event) => {
          if (isPrimaryPress(event)) resize.pointerDown(event.clientX);
        }}
        onKeyDown={(event) => {
          if (resize.press(event)) event.preventDefault();
        }}
      />
      {/* Under the heading while placing, describing the handle. */}
      {placing ? (
        <span id={hintId} className="resize-hint">
          {describePlacement()}
        </span>
      ) : null}
    </div>
  );
}
