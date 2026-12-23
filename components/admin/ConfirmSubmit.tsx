"use client";

import { useFormStatus } from "react-dom";

// A submit button that, while its form is being sent, can't be pressed again,
// so one tap can't turn into two decisions. With `question`, it asks first.
export function ConfirmSubmit({
  question,
  className,
  disabled,
  formAction,
  busyLabel = "Working…",
  children,
}: {
  question?: string;
  formAction?: (form: FormData) => void | Promise<void>;
  className?: string;
  disabled?: boolean;
  busyLabel?: string;
  children: React.ReactNode;
}) {
  const status = useFormStatus();
  const mine = status.pending && (!formAction || status.action === formAction);
  return (
    <button
      type="submit"
      className={`${className ?? ""} disabled:cursor-wait disabled:opacity-60`}
      disabled={disabled || status.pending}
      aria-busy={mine || undefined}
      formAction={formAction}
      onClick={(e) => {
        if (question && !window.confirm(question)) e.preventDefault();
      }}
    >
      {mine ? busyLabel : children}
    </button>
  );
}
