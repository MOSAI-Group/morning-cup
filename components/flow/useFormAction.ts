"use client";

import { useActionState, useRef, useState, useTransition } from "react";

// Runs a server action from a form without React's automatic form reset, so
// typed text and chosen files survive a validation error. The clicked
// button's name/value (e.g. intent=later) is sent along.
// With askFirst, a submit is held until confirmSend() (see SendCheckDialog).
export function useFormAction<S extends object>(
  action: (prev: S, form: FormData) => Promise<S>,
  initial: S,
  { askFirst = false }: { askFirst?: boolean } = {},
) {
  const [state, dispatch, pending] = useActionState<S, FormData>(action, initial as Awaited<S>);
  const [transitioning, startTransition] = useTransition();
  const held = useRef<FormData | null>(null);
  const [asking, setAsking] = useState(false);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const data = new FormData(e.currentTarget, submitter);
    if (askFirst) {
      held.current = data;
      setAsking(true);
      return;
    }
    startTransition(() => dispatch(data));
  };
  const confirmSend = () => {
    const data = held.current;
    held.current = null;
    setAsking(false);
    if (data) startTransition(() => dispatch(data));
  };
  const cancelSend = () => {
    held.current = null;
    setAsking(false);
  };
  return { state, pending: pending || transitioning, onSubmit, asking, confirmSend, cancelSend };
}
