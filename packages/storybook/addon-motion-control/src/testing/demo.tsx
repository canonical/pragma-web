import type { ProfileOptions } from "@canonical/motion-control/dom";
import { useId } from "react";

/**
 * A small mail and projects application for the addon's stories: plain HTML and CSS standing for an
 * application's own components, drawn in one state per frame. The scenes in `scenes.tsx` play over it.
 */

const MESSAGES = [
  ["Ana Lima", "Quarterly report is ready", "09:12"],
  ["Build bot", "Release 2.4 passed every check", "08:47"],
  ["Sam Okafor", "Lunch on Friday?", "08:30"],
  ["Design team", "New icons to review", "Yesterday"],
  ["Priya Nair", "Contract draft, third round", "Yesterday"],
  ["Calendar", "Stand-up moves to 10:00", "Mon"],
  ["Leo Martin", "Photos from the offsite", "Mon"],
  ["Support", "Ticket 4821 is resolved", "Sun"],
  ["Mia Chen", "Can you review my pull request?", "Sun"],
  ["Billing", "Your invoice for November", "Sat"],
] as const;

const takeInitials = (name: string): string =>
  name
    .split(" ")
    .map((word) => word.at(0))
    .join("")
    .slice(0, 2);

/**
 * What the application says about itself to the player: where typed words go (the field each frame marks with
 * `data-mo-line`), what a slide carries, and what rolls by touch and by wheel.
 */
export const PROFILE: ProfileOptions = {
  line: "[data-mo-line]",
  slideTarget: (target) => target.closest<HTMLElement>(".demo-row") ?? target,
  scroll: { touch: ".demo-list", wheel: ".demo-table tbody" },
};

/** The inbox on a phone, in one of its states. */
export const Inbox = ({
  offset = 0,
  held,
  revealed,
  without,
  notice,
  unread = [0, 2],
}: {
  /** How far the list has rolled up, in pixels. */
  offset?: number;
  /** The row a finger holds, with the sheet of what can be done to it. */
  held?: number;
  /** The row slid a little to the start, uncovering what can be done to it. */
  revealed?: number;
  /** The row that is gone. */
  without?: number;
  /** A notice at the foot of the screen. */
  notice?: string;
  /** The rows not read yet. */
  unread?: number[];
}) => (
  <div className="demo-app">
    <div className="demo-bar">
      <h3>Inbox</h3>
      <span className="demo-count">{unread.length} unread</span>
    </div>
    <div className="demo-scroll">
      <ul className="demo-list" style={{ marginTop: -offset }}>
        {MESSAGES.map(([from, subject, time], index) =>
          index === without ? null : (
            <li key={from} className="demo-row-wrap">
              {index === revealed && (
                <span className="demo-actions">
                  <button type="button" className="demo-action-archive">
                    Archive
                  </button>
                  <button type="button" className="demo-action-delete">
                    Delete
                  </button>
                </span>
              )}
              <div
                className={[
                  "demo-row",
                  unread.includes(index) && "is-unread",
                  index === held && "is-held",
                  index === revealed && "is-revealed",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span className="demo-avatar">{takeInitials(from)}</span>
                <span className="demo-from">{from}</span>
                <span className="demo-time">{time}</span>
                <span className="demo-subject">{subject}</span>
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
    {held !== undefined && (
      <>
        <div className="demo-dim" />
        <div className="demo-sheet">
          <p>{MESSAGES.at(held)?.at(1)}</p>
          <button type="button">Reply</button>
          <button type="button">Forward</button>
          <button type="button" className="demo-mark">
            Mark as unread
          </button>
          <button type="button">Delete</button>
        </div>
      </>
    )}
    {notice && (
      <div className="demo-notice">
        {notice} <b>Undo</b>
      </div>
    )}
  </div>
);

/** A message, read on a phone, with a reply that may be written or sent. */
export const Message = ({
  reply,
  sent = false,
}: {
  /** The words in the reply's field; a field with none when left out. */
  reply?: string;
  /** Whether the reply has gone. */
  sent?: boolean;
}) => (
  <div className="demo-app">
    <div className="demo-bar">
      <button type="button" className="demo-back">
        ‹ Inbox
      </button>
    </div>
    <div className="demo-message">
      <h4>Lunch on Friday?</h4>
      <span className="demo-meta">Sam Okafor · 08:30</span>
      <p>
        There is a new place by the river. Shall we try it on Friday at half
        past twelve?
      </p>
      {sent ? (
        <p className="demo-done">Your reply is sent.</p>
      ) : (
        <div className="demo-reply">
          <textarea
            aria-label="Reply"
            data-mo-line
            defaultValue={reply ?? ""}
          />
          <button type="button" className="demo-button is-primary demo-send">
            Send
          </button>
        </div>
      )}
    </div>
  </div>
);

/** Signing in on a phone. */
export const SignIn = ({
  email = "",
  wrong = false,
}: {
  /** The words in the email field. */
  email?: string;
  /** Whether the address was refused. */
  wrong?: boolean;
}) => {
  // Every scene draws its own copy of a frame, so a field's id is one of its own.
  const id = useId();
  return (
    <div className="demo-app">
      <div className="demo-bar">
        <h3>Mail</h3>
      </div>
      <form className="demo-form" onSubmit={(event) => event.preventDefault()}>
        <h4>Sign in</h4>
        <div className={`demo-field${wrong ? " is-wrong" : ""}`}>
          <label htmlFor={id}>Email</label>
          <input id={id} type="email" data-mo-line defaultValue={email} />
          {wrong && (
            <span className="demo-error">No account has this address.</span>
          )}
        </div>
        <button type="submit" className="demo-button is-primary demo-sign-in">
          Sign in
        </button>
      </form>
    </div>
  );
};

/** Sending a file, drawn at one point of its progress. */
export const Upload = ({ done }: { done: number }) => (
  <div className="demo-app">
    <div className="demo-bar">
      <h3>Attachments</h3>
    </div>
    <div className="demo-form">
      <h4>report-q4.pdf</h4>
      <div className="demo-progress">
        <i style={{ width: `${done}%` }} />
      </div>
      {done < 100 ? (
        <span className="demo-meta">Sending · {done}%</span>
      ) : (
        <span className="demo-done">Sent, 2.4 MB</span>
      )}
    </div>
  </div>
);

const PROJECTS = [
  ["Website refresh", "Ana Lima", "Live", "Today"],
  ["Mobile app 3.0", "Sam Okafor", "Draft", "Today"],
  ["Billing migration", "Priya Nair", "Late", "Yesterday"],
  ["Design tokens", "Mia Chen", "Live", "Yesterday"],
  ["Help centre", "Leo Martin", "Draft", "Mon"],
  ["Partner portal", "Ana Lima", "Live", "Mon"],
  ["Search rework", "Sam Okafor", "Late", "Sun"],
  ["Onboarding emails", "Priya Nair", "Draft", "Sat"],
  ["Status page", "Mia Chen", "Live", "Fri"],
  ["Data export", "Leo Martin", "Draft", "Thu"],
  ["Accessibility audit", "Ana Lima", "Live", "Wed"],
  ["Pricing page", "Sam Okafor", "Draft", "Tue"],
] as const;

const PILL: Record<string, string> = {
  Live: "demo-pill is-live",
  Late: "demo-pill is-late",
  Draft: "demo-pill",
};

/** The projects on a wide screen, in one of their states. */
export const Projects = ({
  offset = 0,
  dialog,
  saving = false,
  created = false,
  search = "",
  found,
}: {
  /** How far the table has rolled up, in pixels. */
  offset?: number;
  /** The new project's dialog, with the words in its name field. */
  dialog?: string;
  /** Whether the dialog is creating the project. */
  saving?: boolean;
  /** Whether the new project is made: it heads the table, with a notice. */
  created?: boolean;
  /** The words in the search field. */
  search?: string;
  /** The projects a search found, by name; every project when left out. */
  found?: string[];
}) => {
  const rows = [
    ...(created ? [["Spring campaign", "You", "Draft", "Now"] as const] : []),
    ...PROJECTS,
  ].filter(([name]) => found === undefined || found.includes(name));
  const id = useId();
  return (
    <div className="demo-app demo-desk">
      <nav className="demo-nav">
        <strong>Acme</strong>
        <a href="#overview">Overview</a>
        <a href="#projects" className="is-current">
          Projects
        </a>
        <a href="#invoices">Invoices</a>
        <a href="#team">Team</a>
        <a href="#settings">Settings</a>
      </nav>
      <div className="demo-main">
        <div className="demo-head">
          <h3>Projects</h3>
          <input
            className="demo-search"
            aria-label="Search projects"
            placeholder="Search projects"
            data-mo-line={dialog === undefined ? "" : undefined}
            defaultValue={search}
          />
          <button type="button" className="demo-button is-primary demo-new">
            New project
          </button>
        </div>
        {found ? (
          <p className="demo-results">
            {found.length} found for “{search}”
          </p>
        ) : (
          <span />
        )}
        <div className="demo-table-scroll">
          <table className="demo-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody style={{ transform: `translateY(${-offset}px)` }}>
              {rows.map(([name, owner, status, updated]) => (
                <tr
                  key={name}
                  className={
                    created && name === "Spring campaign" ? "is-new" : undefined
                  }
                >
                  <td>{name}</td>
                  <td>{owner}</td>
                  <td>
                    <span className={PILL[status]}>{status}</span>
                  </td>
                  <td>{updated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {dialog !== undefined && (
          <>
            <div className="demo-dim" />
            <form
              className="demo-dialog"
              onSubmit={(event) => event.preventDefault()}
            >
              <h4>New project</h4>
              <div className="demo-field">
                <label htmlFor={id}>Name</label>
                <input id={id} data-mo-line defaultValue={dialog} />
              </div>
              <div className="demo-dialog-actions">
                <button type="button" className="demo-button">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="demo-button is-primary demo-create"
                  disabled={saving}
                >
                  {saving && <span className="demo-spinner" />}
                  {saving ? "Creating…" : "Create"}
                </button>
              </div>
            </form>
          </>
        )}
        {created && (
          <div className="demo-notice">
            “Spring campaign” is created. <b>Open</b>
          </div>
        )}
      </div>
    </div>
  );
};
