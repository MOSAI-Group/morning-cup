"use client";

// A submit button that asks first.
export function ConfirmSubmit({
  question,
  className,
  disabled,
  children,
}: {
  question: string;
  className?: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      className={className}
      disabled={disabled}
      onClick={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
