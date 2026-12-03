/** What `TaskList` shows: the tasks, which one is selected, a notice in place of one, and the words in the line. */
export interface TaskListProps {
  /** The tasks, in order. */
  tasks: string[];
  /** The index of the selected task. */
  selected?: number;
  /** A notice shown in place of a task that was removed, at that task's index. */
  removed?: { at: number; notice: string };
  /** The index of the task whose menu is open. */
  menu?: number;
  /** The words in the line a task is written in. */
  draft?: string;
}

/**
 * A small application screen for stories and tests: a list of tasks and a line to add one. It stands for the
 * application's own components, which a scene plays over.
 */
const TaskList = ({
  tasks,
  selected,
  removed,
  menu,
  draft = "",
}: TaskListProps) => (
  <div className="tasks">
    <div className="tasks-top">Tasks</div>
    <div className="tasks-list">
      <h3 className="tasks-head">This week · {tasks.length}</h3>
      {tasks.map((task, index) =>
        removed?.at === index ? (
          <p className="tasks-note" key={task}>
            {removed.notice}
          </p>
        ) : (
          <div className="tasks-item" key={task}>
            <button
              type="button"
              className={`tasks-row${selected === index ? " on" : ""}`}
            >
              <b>{index + 1}</b>
              <span>{task}</span>
            </button>
            {menu === index && (
              <div className="tasks-menu" role="menu">
                <button type="button" role="menuitem">
                  Edit
                </button>
                <button type="button" role="menuitem">
                  Move to next week
                </button>
                <button type="button" role="menuitem" className="tasks-remove">
                  Remove
                </button>
              </div>
            )}
          </div>
        ),
      )}
    </div>
    <label className="tasks-line">
      <b>Add</b>
      <input placeholder="Write a task" defaultValue={draft} />
    </label>
  </div>
);

export default TaskList;
