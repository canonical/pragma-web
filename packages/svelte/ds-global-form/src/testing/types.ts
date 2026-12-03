/**
 * Types shared by the test fixtures and helpers: the inputs of the remote
 * forms the fixtures render, and the parts of SvelteKit they stand in for.
 */

/** The functions of SvelteKit's form module that a remote form's fields use. */
export type KitFormUtils = {
  create_field_proxy(
    target: object,
    getInput: () => unknown,
    setInput: (path: (string | number)[], value: unknown) => void,
    getIssues: () => Record<string, unknown[]>,
  ): unknown;
  deep_set(object: object, keys: string[], value: unknown): void;
  flatten_issues(issues: unknown[]): Record<string, unknown[]>;
  normalize_issue(issue: unknown): unknown;
};

/** A remote form's input with one field per `Field` kind. */
export type RemoteFieldsInput = {
  text?: string;
  email?: string;
  tel?: string;
  url?: string;
  password?: string;
  number?: number;
  checkbox?: boolean;
  switch?: boolean;
  hidden?: number;
  range?: number;
  rating?: number;
  select?: string;
  selectMany?: string[];
  combobox?: string;
  comboboxMany?: string[];
  choices?: string;
  choicesMany?: string[];
  richChoices?: string;
  richChoicesMany?: string[];
  textarea?: string;
  date?: string;
  time?: string;
  datetime?: string;
  file?: File;
  files?: File[];
  color?: string;
  phone?: string;
  custom?: number;
};

/** The input of the remote form `RemoteOwnedForm` owns its fields with. */
export type RemoteOwnedInput = {
  name?: string;
  nickname?: string;
  age?: number;
  address?: { city?: string };
  contacts?: { email?: string }[];
};
