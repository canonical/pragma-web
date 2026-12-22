/**
 * Types shared by the test fixtures and helpers: the inputs and answers of
 * the forms the fixtures render, and the parts of SvelteKit they stand in for.
 */

import type { z } from "zod";
import type {
  RemoteFormFieldType,
  RemoteFormIssue,
} from "../lib/utils/index.js";
import type { contactSchema } from "./fixtures.js";

/** Structural copy of SvelteKit's `ActionResult` (Kit 2 and Kit 3). */
export type ActionResult<
  Success extends Record<string, unknown> | undefined = Record<string, unknown>,
  Failure extends Record<string, unknown> | undefined = Record<string, unknown>,
> =
  | { type: "success"; status: number; data?: Success; location?: string }
  | { type: "failure"; status: number; data?: Failure; location?: string }
  | { type: "redirect"; status: number; location: string }
  | { type: "error"; status?: number; error: unknown; location?: string };

/** Structural copy of SvelteKit's `SubmitFunction` (Kit 2 and Kit 3). */
export type SubmitFunction<
  Success extends Record<string, unknown> | undefined = Record<string, unknown>,
  Failure extends Record<string, unknown> | undefined = Record<string, unknown>,
> = (input: {
  action: URL;
  formData: FormData;
  formElement: HTMLFormElement;
  controller: AbortController;
  submitter: HTMLElement | null;
  cancel: () => void;
}) =>
  | void
  | Promise<void>
  | ((opts: {
      formData: FormData;
      formElement: HTMLFormElement;
      action: URL;
      result: ActionResult<Success, Failure>;
      update: (options?: {
        reset?: boolean;
        invalidateAll?: boolean;
        refreshAll?: boolean;
        navigate?: boolean;
      }) => Promise<void>;
    }) => void | Promise<void>)
  | Promise<
      | void
      | ((opts: {
          formData: FormData;
          formElement: HTMLFormElement;
          action: URL;
          result: ActionResult<Success, Failure>;
          update: (options?: {
            reset?: boolean;
            invalidateAll?: boolean;
            refreshAll?: boolean;
            navigate?: boolean;
          }) => Promise<void>;
        }) => void | Promise<void>)
    >;

type DeepPartial<T> = T extends Record<PropertyKey, unknown> | unknown[]
  ? {
      [K in keyof T]?: T[K] extends Record<PropertyKey, unknown> | unknown[]
        ? DeepPartial<T[K]>
        : T[K];
    }
  : T | undefined;

type RemoteFieldMethods<T> = {
  value(): DeepPartial<T>;
  set(input: DeepPartial<T>): DeepPartial<T>;
  issues(): RemoteFormIssue[] | undefined;
};

type RemoteFieldProxy<Value> = RemoteFieldMethods<Value> & {
  as<Type extends RemoteFormFieldType<Value>>(
    type: Type,
    value?: unknown,
    checked?: boolean,
  ): { name: string };
};

/** Structural copy of SvelteKit's `RemoteFormFields<T>` (Kit 2 and Kit 3). */
export type RemoteFormFields<T> =
  NonNullable<T> extends string | number | boolean | File
    ? RemoteFieldProxy<NonNullable<T>>
    : [NonNullable<T>] extends [string[] | File[]]
      ? RemoteFieldProxy<NonNullable<T>> & {
          [K in number]: RemoteFieldProxy<NonNullable<T>[number]>;
        }
      : [NonNullable<T>] extends [Array<infer Item>]
        ? RemoteFieldMethods<NonNullable<T>> & {
            allIssues(): RemoteFormIssue[] | undefined;
          } & {
            [K in number]: RemoteFormFields<Item>;
          }
        : RemoteFieldMethods<T> & {
            allIssues(): RemoteFormIssue[] | undefined;
          } & {
            [K in keyof T]-?: RemoteFormFields<T[K]>;
          };

/** The context SvelteKit 3 passes to `create_field_proxy`. */
export type Kit3FieldContext = {
  form_id: string;
  get: () => unknown;
  set: (path: (string | number)[], value: unknown) => void;
  get_issues: () => Record<string, unknown[]>;
  get_touched: () => Record<string, boolean>;
  get_dirty: () => Record<string, boolean>;
};

/** The functions of SvelteKit's form module that a remote form's fields use. */
export type KitFormUtils = {
  create_field_proxy:
    | ((
        target: object,
        getInput: () => unknown,
        setInput: (path: (string | number)[], value: unknown) => void,
        getIssues: () => Record<string, unknown[]>,
        path?: (string | number)[],
      ) => unknown)
    | ((
        context: Kit3FieldContext,
        target?: object,
        path?: (string | number)[],
      ) => unknown);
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

/** SvelteKit's `enhance` action, as `fromAction` takes it. */
export type Enhance = (
  form: HTMLFormElement,
  submit?: SubmitFunction,
) => { destroy(): void };

/** A SvelteKit action's answer: the posted values and the messages. */
export type ActionAnswer = {
  values?: { name?: string; email?: string };
  errors?: { email?: string };
};

/** The values of the action form fixtures, as the shared schema reads them. */
export type ContactInput = z.input<typeof contactSchema>;
