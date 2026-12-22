"use client";

import { useActionState, useTransition } from "react";

// Runs a server action from a form without React's automatic form reset, so
// typed text and chosen files survive a validation error. The clicked
// button's name/value (e.g. intent=later) is sent along.
export function useFormAction<S extends object>(
  action: (prev: S, form: FormData) => Promise<S>,
  initial: S,
) {
  const [state, dispatch, pending] = useActionState<S, FormData>(
    action,
    initial as Awaited<S>,
  );
  const [transitioning, startTransition] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    const data = new FormData(e.currentTarget, submitter);
    startTransition(() => dispatch(data));
  };
  return { state, pending: pending || transitioning, onSubmit };
}
