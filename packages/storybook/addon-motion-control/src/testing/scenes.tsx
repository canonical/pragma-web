import type { Scene } from "@canonical/motion-control/cast";
import { MotionScene } from "@canonical/react-motion-control";
import type { ReactNode } from "react";
import { Inbox, Message, Projects, SignIn, Upload } from "./demo.js";

/**
 * The scenes of the addon's stories, one or more for every kind of step `@canonical/motion-control` plays, and
 * the frames they play over: the phone's mail and the wide screen's projects, from `demo.tsx`. A scene shows
 * only the frames its steps name; the others take no room.
 */

const makeFrame = (name: string, code: string, children: ReactNode) => (
  <MotionScene.Frame key={name} name={name} code={code}>
    {children}
  </MotionScene.Frame>
);

/** The phone's frames: the inbox, a message, signing in and sending a file, each in its states. */
export const PHONE = [
  makeFrame("inbox.list", "I1", <Inbox />),
  makeFrame("inbox.scrolled", "I2", <Inbox offset={190} />),
  makeFrame("inbox.held", "I3", <Inbox held={3} />),
  makeFrame(
    "inbox.marked",
    "I4",
    <Inbox unread={[0, 2, 3]} notice="Marked as unread." />,
  ),
  makeFrame("inbox.revealed", "I5", <Inbox revealed={1} />),
  makeFrame(
    "inbox.archived",
    "I6",
    <Inbox without={1} notice="Conversation archived." />,
  ),
  makeFrame(
    "inbox.deleted",
    "I7",
    <Inbox without={1} notice="Conversation deleted." />,
  ),
  makeFrame("message.open", "M1", <Message />),
  makeFrame(
    "message.reply",
    "M2",
    <Message reply="Friday works. See you there at half past twelve!" />,
  ),
  makeFrame("message.sent", "M3", <Message sent />),
  makeFrame("signin.empty", "S1", <SignIn />),
  makeFrame("signin.wrong", "S2", <SignIn email="sam@example.con" wrong />),
  makeFrame("signin.fixed", "S3", <SignIn email="sam@example.co" />),
  ...[0, 20, 40, 60, 80, 100].map((done, index) =>
    makeFrame(`upload.${done}`, `U${index + 1}`, <Upload done={done} />),
  ),
];

/** The wide screen's frames: the projects, their dialog and their search, each in its states. */
export const WIDE = [
  makeFrame("projects.list", "P1", <Projects />),
  makeFrame("projects.scrolled", "P2", <Projects offset={160} />),
  makeFrame("projects.dialog", "P3", <Projects dialog="" />),
  makeFrame("projects.named", "P4", <Projects dialog="Spring campaign" />),
  makeFrame(
    "projects.saving",
    "P5",
    <Projects dialog="Spring campaign" saving />,
  ),
  makeFrame("projects.created", "P6", <Projects created />),
  makeFrame("projects.search", "P7", <Projects search="billingg" />),
  makeFrame(
    "projects.found",
    "P8",
    <Projects search="billing" found={["Billing migration"]} />,
  ),
];

/**
 * The frames of the stories held at a pose: a message, its reply written and its reply sent. Each goes by a
 * name of letters alone, which a link and a Chromatic mode can carry as they are.
 */
export const REPLY = [
  makeFrame("open", "R1", <Message />),
  makeFrame(
    "reply",
    "R2",
    <Message reply="Friday works. See you there at half past twelve!" />,
  ),
  makeFrame("sent", "R3", <Message sent />),
];

const selectRow = (place: number): string =>
  `.demo-row-wrap:nth-child(${place}) .demo-row`;

/** A tap: a finger, down and up, on a message, which opens. */
export const TAP: Scene = {
  id: "tap",
  title: "Opening a message",
  steps: [
    { frame: "inbox.list", hold: 1000, say: "The inbox, newest first." },
    { do: "tap", on: selectRow(3), say: "A tap on Sam's message." },
    { frame: "message.open", hold: 1800, say: "The message opens." },
  ],
};

/** A hold: a finger that stays on a message while its ring fills, then a sheet of choices. */
export const HOLD: Scene = {
  id: "hold",
  title: "Marking a message as unread",
  steps: [
    {
      frame: "inbox.list",
      hold: 900,
      say: "The design team's message is read.",
    },
    { do: "hold", on: selectRow(4), say: "A finger holds the message." },
    { frame: "inbox.held", hold: 900, say: "A sheet of what can be done." },
    { do: "tap", on: ".demo-mark", say: "A tap on Mark as unread." },
    { frame: "inbox.marked", hold: 1600, say: "It is unread again." },
  ],
};

/** A slide all the way to the end: the row goes with the finger, and the message is archived. */
export const SLIDE: Scene = {
  id: "slide",
  title: "Archiving a message",
  steps: [
    { frame: "inbox.list", hold: 900, say: "The build bot's message is read." },
    {
      do: "slide",
      on: selectRow(2),
      to: "end",
      depth: "deep",
      say: "A slide all the way to the end.",
    },
    { frame: "inbox.archived", hold: 1800, say: "Archived, with a way back." },
  ],
};

/** A short slide to the start: the row moves a little and uncovers what can be done to it. */
export const SLIDE_SHORT: Scene = {
  id: "slide-short",
  title: "Deleting a message",
  steps: [
    { frame: "inbox.list", hold: 900, say: "The build bot's message again." },
    {
      do: "slide",
      on: selectRow(2),
      to: "start",
      depth: "short",
      say: "A short slide to the start.",
    },
    {
      frame: "inbox.revealed",
      hold: 900,
      say: "Archive and Delete are uncovered.",
    },
    { do: "tap", on: ".demo-action-delete", say: "A tap on Delete." },
    { frame: "inbox.deleted", hold: 1600, say: "Deleted, with a way back." },
  ],
};

/** A scroll by touch: a finger rolls the list up, and the older messages come into view. */
export const DRAG: Scene = {
  id: "drag",
  title: "Rolling the inbox",
  steps: [
    {
      frame: "inbox.list",
      hold: 900,
      say: "Ten messages; the screen shows seven.",
    },
    { do: "drag", on: ".demo-scroll", dy: -190, say: "A finger rolls it up." },
    {
      frame: "inbox.scrolled",
      hold: 1600,
      say: "The older messages come into view.",
    },
  ],
};

/** A frame that types its own words: the reply's field fills letter by letter before the frame holds. */
export const TYPED_FRAME: Scene = {
  id: "typed-frame",
  title: "Writing a reply",
  steps: [
    { frame: "message.open", hold: 800, say: "Sam asks about Friday." },
    { do: "tap", on: "textarea", say: "A tap in the reply." },
    {
      frame: "message.reply",
      type: true,
      cps: 20,
      hold: 700,
      say: "The reply arrives, letter by letter.",
    },
    { do: "tap", on: ".demo-send", say: "A tap on Send." },
    { frame: "message.sent", hold: 1400, say: "The reply is sent." },
  ],
};

/**
 * Answering a message, for the stories held at a pose: the message, a tap that takes the keys to its reply,
 * the message again with the reply ready, the answer typed, and sent. It shows the message's frame twice.
 */
export const REPLYING: Scene = {
  id: "replying",
  title: "Answering Sam",
  steps: [
    { frame: "open", hold: 900, say: "Sam asks about Friday." },
    { do: "tap", on: "textarea", say: "A tap in the reply." },
    {
      frame: "open",
      hold: 700,
      cut: "none",
      say: "The reply is ready for the keys.",
    },
    {
      frame: "reply",
      type: true,
      cps: 20,
      hold: 700,
      cut: "none",
      say: "The answer arrives, letter by letter.",
    },
    { do: "tap", on: ".demo-send", say: "A tap on Send." },
    { frame: "sent", hold: 1400, say: "The reply is sent." },
  ],
};

/** A pointer: the mouse rests on a row and on a link, and each answers as it would to a real pointer. */
export const MOVE: Scene = {
  id: "move",
  title: "Looking over the projects",
  device: "wide",
  steps: [
    { frame: "projects.list", hold: 900, say: "The projects, latest first." },
    {
      do: "move",
      on: ".demo-table tbody tr:nth-child(3)",
      at: [0.2, 0.5],
      say: "The pointer rests on a late project; its row lights up.",
    },
    { do: "wait", ms: 900 },
    {
      do: "move",
      on: ".demo-nav a:nth-of-type(3)",
      at: [0.3, 0.5],
      say: "Then on Invoices, in the side.",
    },
    { do: "wait", ms: 1000 },
  ],
};

/** A click: the pointer, and a ring at its tip, on a button that opens a dialog. */
export const CLICK: Scene = {
  id: "click",
  title: "Starting a project",
  device: "wide",
  steps: [
    { frame: "projects.list", hold: 900, say: "The projects." },
    { do: "click", on: ".demo-new", say: "A click on New project." },
    {
      frame: "projects.dialog",
      hold: 1600,
      say: "A dialog asks for its name.",
    },
  ],
};

/** A wheel: the pointer over the table, and a wheel that turns, rolling the rows under their heading. */
export const WHEEL: Scene = {
  id: "wheel",
  title: "Scrolling the projects",
  device: "wide",
  steps: [
    {
      frame: "projects.list",
      hold: 800,
      say: "Twelve projects; the screen shows eight.",
    },
    {
      do: "move",
      on: ".demo-table tbody tr:nth-child(4)",
      at: [0.3, 0.5],
      say: "The pointer goes to the table.",
    },
    { do: "wheel", dy: -160, say: "The wheel turns; the heading stays." },
    {
      frame: "projects.scrolled",
      hold: 1500,
      say: "The older projects come into view.",
    },
  ],
};

/** Keys: Backspace takes back the last letter of the search, and Enter runs it. */
export const KEY: Scene = {
  id: "key",
  title: "Searching the projects",
  device: "wide",
  steps: [
    {
      frame: "projects.search",
      hold: 1000,
      say: "A search with one letter too many.",
    },
    { do: "key", k: "Backspace", say: "Backspace takes it back." },
    { do: "key", k: "Enter", say: "Enter searches." },
    { frame: "projects.found", hold: 1600, say: "One project is found." },
  ],
};

/** Typing: words of the step's own arrive at the end of the field, then a key sends them. */
export const TYPE: Scene = {
  id: "type",
  title: "Naming a project",
  device: "wide",
  steps: [
    {
      frame: "projects.dialog",
      hold: 800,
      say: "The dialog's field is empty.",
    },
    {
      do: "type",
      text: "Spring campaign",
      cps: 14,
      say: "The name arrives, letter by letter.",
    },
    { do: "key", k: "Enter", say: "Enter creates it." },
    {
      frame: "projects.created",
      hold: 1600,
      say: "The project heads the list.",
    },
  ],
};

/** A wait: nothing is drawn while the application works, between a frame and the next. */
export const WAIT: Scene = {
  id: "wait",
  title: "Creating a project",
  device: "wide",
  steps: [
    { frame: "projects.named", hold: 900, say: "The new project has a name." },
    { do: "click", on: ".demo-create", say: "A click on Create." },
    { frame: "projects.saving", hold: 300, say: "The server is at work." },
    { do: "wait", ms: 1400 },
    {
      frame: "projects.created",
      hold: 1600,
      say: "The project heads the list.",
    },
  ],
};

/** Frames alone, each coming in with a dip, so a reader sees that the screen changed. */
export const CUTS: Scene = {
  id: "cuts",
  title: "From a message to its reply",
  steps: [
    { frame: "message.open", hold: 1300, say: "A message." },
    { frame: "message.reply", hold: 1300, say: "A reply, written." },
    { frame: "message.sent", hold: 1500, say: "The reply, sent." },
  ],
};

/** A movement drawn as a run of in-between frames, each coming in at full strength: `cut: "none"`. */
export const NO_CUT: Scene = {
  id: "no-cut",
  title: "Sending a file",
  steps: [
    { frame: "upload.0", hold: 500, say: "The file starts to go." },
    ...[20, 40, 60, 80].map((done) => ({
      frame: `upload.${done}`,
      hold: 260,
      cut: "none" as const,
    })),
    { frame: "upload.100", hold: 1600, cut: "none", say: "Sent." },
  ],
};

/**
 * A clip: a longer journey in chapters, with what it is about. It mixes typing, a key that takes a letter
 * back, taps and scrolls by touch, as a clip of a real journey does.
 */
export const CLIP: Scene = {
  id: "answer",
  title: "Answering a message",
  clip: true,
  about: { kind: "Journey", name: "Answer a message" },
  steps: [
    {
      frame: "signin.empty",
      hold: 1200,
      chapter: "Sign in",
      say: "Sam opens Mail.",
    },
    {
      do: "type",
      text: "sam@example.con",
      say: "The address, with a slip at its end.",
    },
    { do: "tap", on: ".demo-sign-in", say: "A tap on Sign in." },
    {
      frame: "signin.wrong",
      hold: 1800,
      say: "No account has that address.",
    },
    { do: "key", k: "Backspace", say: "Backspace takes the slip back." },
    { frame: "signin.fixed", hold: 300, cut: "none" },
    { do: "type", text: "m", say: "The right letter." },
    { do: "tap", on: ".demo-sign-in", say: "Sign in again." },
    {
      frame: "inbox.list",
      hold: 1500,
      chapter: "Find",
      say: "The inbox.",
    },
    { do: "drag", on: ".demo-scroll", dy: -190, say: "A look further down." },
    { frame: "inbox.scrolled", hold: 1200, say: "Nothing new down there." },
    { do: "drag", on: ".demo-scroll", dy: 190, say: "Back to the top." },
    { frame: "inbox.list", hold: 900, say: "Sam's own message is third." },
    { do: "tap", on: selectRow(3), say: "A tap opens it." },
    {
      frame: "message.open",
      hold: 1600,
      chapter: "Reply",
      say: "Lunch on Friday?",
    },
    { do: "tap", on: "textarea", say: "A tap in the reply." },
    {
      frame: "message.reply",
      type: true,
      cps: 18,
      hold: 900,
      say: "The answer.",
    },
    { do: "tap", on: ".demo-send", say: "A tap on Send." },
    { frame: "message.sent", hold: 2400, say: "Sent." },
  ],
};

/** A tap the reader does themselves: with `practice`, the scene stops at it until the reader presses the row. */
export const PRACTICE: Scene = {
  id: "practice",
  title: "Opening a message yourself",
  steps: [
    { frame: "inbox.list", hold: 1000, say: "The inbox." },
    {
      do: "tap",
      on: selectRow(3),
      practice: true,
      say: "Your turn: tap Sam's message.",
    },
    { frame: "message.open", hold: 1800, say: "The message opens." },
  ],
};

/** A scene that stops at its end instead of starting again. */
export const ONCE: Scene = { ...SLIDE, id: "once", loop: false };
