"use client";

// Wraps a profile preview: tabs and other buttons still work, but links
// (which would lead to pages that don't exist until it's live) do nothing.
export function PreviewFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest("a")) e.preventDefault();
      }}
      onSubmitCapture={(e) => e.preventDefault()}
    >
      {children}
    </div>
  );
}
