// The example application's frames, its profile and its casts, shared by every example.
// A classic script: it defines window.DEMO, so pages that import modules and pages that do not can both use it.
(() => {
  const row = (n, text, on) =>
    `<p class="app-row${on ? " on" : ""}"><b>${n}</b><span>${text}</span></p>`;
  const tasks = [
    "Buy tomatoes",
    "Call the plumber",
    "Renew the passport",
    "Water the plants",
    "Book the train",
    "Pay the rent",
  ];
  const list = (from, on, extra = "") =>
    `<h3 class="app-head">This week · ${tasks.length}</h3>${tasks
      .slice(from)
      .map((t, i) => row(from + i + 1, t, from + i + 1 === on))
      .join("")}${extra}`;
  const phone = (body, line = "") =>
    `<div class="app"><div class="app-top">Tasks</div><div class="app-list">${body}</div><div class="app-line"><b>Add</b><span data-mo-line>${line}</span></div></div>`;
  const wide = (body, side) =>
    `<div class="app wide"><div class="app-top">Tasks</div><div class="app-list">${body}</div><div class="app-side"><p>${side}</p></div><div class="app-line"><b>Add</b><span data-mo-line></span></div></div>`;

  // Each frame is one drawn state. In a real project these are your own prototypes or rendered components.
  const frames = [
    ["list.rest", "L1", "rest", "phone", phone(list(0, 3))],
    ["list.scrolled", "L2", "scrolled", "phone", phone(list(2, 5))],
    [
      "list.removed",
      "L3",
      "removed",
      "phone",
      phone(
        list(0, 0).replace(
          row(3, tasks[2]),
          '<p class="app-note">Removed “Renew the passport” · Undo</p>',
        ),
      ),
    ],
    ["list.typing", "L4", "typing", "phone", phone(list(3, 0), "Fix the bike")],
    [
      "list.added",
      "L5",
      "added",
      "phone",
      phone(list(3, 7, row(7, "Fix the bike", true))),
    ],
    [
      "desk.rest",
      "D1",
      "rest",
      "wide",
      wide(list(0, 3), "Renew the passport<br>Due on Friday."),
    ],
    [
      "desk.scrolled",
      "D2",
      "scrolled",
      "wide",
      wide(list(2, 5), "Book the train<br>Due on Monday."),
    ],
  ];
  const framesHtml = frames
    .map(
      ([id, code, state, device, html]) =>
        `<div data-frame="${id}" data-code="${code}" data-state="${state}" data-device="${device}">${html}</div>`,
    )
    .join("");

  // What motion cannot guess about these frames.
  const profile = {
    shells: {
      phone: '<div class="shell-phone"><div class="mo-screen"></div></div>',
      wide: '<div class="shell-wide"><div class="mo-screen"></div></div>',
    },
    scroll: { touch: ".app-list", wheel: ".app-list" },
    // The heading of the list stays in place while the rows roll under it.
    stick: (rolling) => {
      const head = rolling.querySelector(".app-head");
      return head ? { box: rolling, head } : undefined;
    },
    // A slide that starts anywhere on a row carries the whole row.
    slideTarget: (target) => target.closest(".app-row") ?? target,
  };

  const scenes = [
    {
      id: "scroll",
      title: "Rolling the list",
      steps: [
        { frame: "list.rest", hold: 1100, say: "At rest. Task 3 is selected." },
        { do: "drag", dy: -90, say: "A finger rolls the list up." },
        {
          frame: "list.scrolled",
          hold: 1800,
          say: "The heading stays; the rows go under it.",
        },
      ],
    },
    {
      id: "remove",
      title: "Sliding a task away",
      steps: [
        { frame: "list.rest", hold: 1000, say: "Task 3 is selected." },
        {
          do: "slide",
          on: ".app-row.on",
          to: "end",
          depth: "deep",
          say: "A slide all the way to the end.",
        },
        {
          frame: "list.removed",
          hold: 2200,
          say: "Removed, with the way back.",
        },
      ],
    },
    {
      id: "add",
      title: "Adding a task",
      steps: [
        { frame: "list.rest", hold: 900, say: "At rest." },
        {
          do: "tap",
          on: ".app-line",
          practice: true,
          say: "A tap on the line.",
        },
        {
          frame: "list.typing",
          type: true,
          hold: 600,
          say: "The words arrive in the line.",
        },
        { do: "key", k: "Enter", say: "Enter adds it." },
        { frame: "list.added", hold: 2000, say: "The new task, selected." },
      ],
    },
    {
      id: "wheel",
      title: "Scrolling with a mouse",
      device: "wide",
      steps: [
        {
          frame: "desk.rest",
          hold: 1000,
          say: "A wide screen: the side shows the selected task.",
        },
        {
          do: "move",
          on: ".app-row:nth-of-type(4)",
          at: [0.4, 0.5],
          say: "The pointer over a task: the row answers.",
        },
        { do: "wheel", dy: -90, say: "The wheel turns." },
        {
          frame: "desk.scrolled",
          hold: 1800,
          say: "The heading stays here too.",
        },
      ],
    },
  ];

  window.DEMO = { framesHtml, profile, scenes };
})();
