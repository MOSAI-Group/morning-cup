"use client";

// A submit button that asks first.
export function ConfirmSubmit({
  question,
  className,
  disabled,
  formAction,
  children,
}: {
  question: string;
  formAction?: (form: FormData) => void | Promise<void>;
  className?: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      className={className}
      disabled={disabled}
      formAction={formAction}
      onClick={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
