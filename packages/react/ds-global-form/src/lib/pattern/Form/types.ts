import type { ComponentProps } from "react";
import type { UseFormProps, UseFormReturn } from "react-hook-form";

type OwnProps = {
  /** Callback invoked with form data on successful submission. */
  onSubmit: (data: Record<string, unknown>) => void | Promise<void>;
  /** Externally managed useForm return value. When provided, Form wraps these methods in FormProvider without calling useForm internally. */
  methods?: UseFormReturn;
  /** Default field values. Ignored when methods is provided. */
  defaultValues?: UseFormProps["defaultValues"];
  /** Validation trigger mode. Ignored when methods is provided. */
  mode?: UseFormProps["mode"];
};

export type FormProps = OwnProps & Omit<ComponentProps<"form">, keyof OwnProps>;
