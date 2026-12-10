"use client";

import { useId, type InputHTMLAttributes } from "react";

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  error?: string | undefined;
};

export function TextField({ label, error, className = "", ...props }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-muted">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error !== undefined ? errorId : undefined}
        className={`min-h-12 w-full rounded-xl border border-line bg-black/30 px-4 text-base text-ink placeholder:text-muted/60 aria-invalid:border-accent ${className}`}
        {...props}
      />
      {error !== undefined && (
        <p id={errorId} role="alert" className="text-sm text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
