/**
 * What an action of the filters takes. It draws a link before scripts run and
 * a button after, so it has no one root whose native props it could extend.
 */
export type FilterActionProps = {
  /** The control: its words, and where it leads until scripts run. */
  readonly action: {
    readonly id: string;
    readonly label: string;
    readonly href: string | null;
  };
  /** Run once it is pressed, with its id. */
  readonly onChoose: (id: string) => void;
  readonly className: string;
};
