"use client";

import { useActionState, useId, useMemo, useRef, useState } from "react";
import { sendMessage, type SendState } from "@/app/portal/messages/actions";
import { textareaClass } from "@/components/flow/ui";

export type Person = {
  id: string;
  name: string;
  detail: string; // "Business · Category", shown under the name
  photo: string | null;
  search: string; // everything you can find them by, lower case
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function Avatar({ p, size = 36 }: { p: Person; size?: number }) {
  return p.photo ? (
    <img src={p.photo} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-full bg-[#eef2fb] text-xs font-bold text-navy" style={{ width: size, height: size }}>
      {initialsOf(p.name)}
    </span>
  );
}

// New message: a To field that finds a member by anything about them (name,
// business, category, title, city, services), then the message.
export function ComposeForm({ people, initialTo }: { people: Person[]; initialTo?: string }) {
  const [state, action, pending] = useActionState<SendState, FormData>(sendMessage, {});
  const [to, setTo] = useState<Person | null>(people.find((p) => p.id === initialTo) ?? null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const listId = useId();

  const matches = useMemo(() => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const found = words.length ? people.filter((p) => words.every((w) => p.search.includes(w))) : people;
    return found.slice(0, 8);
  }, [text, people]);

  const choose = (p: Person) => {
    setTo(p);
    setText("");
    setOpen(false);
    body.current?.focus();
  };

  return (
    <form action={action} className="flex flex-col">
      <input type="hidden" name="to" value={to?.id ?? ""} />
      <div className="relative flex min-h-[58px] items-center gap-3 border-b border-line px-4 md:px-5">
        <label htmlFor={`${listId}-to`} className="text-[15px] font-semibold text-[#5e6676]">
          To
        </label>
        {to ? (
          <span className="flex min-w-0 items-center gap-2 rounded-full bg-[#eef2fb] py-1 pr-1 pl-1">
            <Avatar p={to} size={28} />
            <span className="truncate text-[15px] font-bold">{to.name}</span>
            <button
              type="button"
              onClick={() => {
                setTo(null);
                requestAnimationFrame(() => input.current?.focus());
              }}
              aria-label={`Remove ${to.name}`}
              className="grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-lg leading-none text-[#4a5568] hover:bg-white"
            >
              ×
            </button>
          </span>
        ) : (
          <>
            <input
              ref={input}
              id={`${listId}-to`}
              role="combobox"
              aria-expanded={open && matches.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={open && matches[active] ? `${listId}-${matches[active].id}` : undefined}
              autoComplete="off"
              autoFocus
              value={text}
              placeholder="Name, business, category…"
              onChange={(e) => {
                setText(e.target.value);
                setOpen(true);
                setActive(0);
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setOpen(true);
                  setActive((a) => Math.min(a + 1, matches.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(a - 1, 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  if (matches[active]) choose(matches[active]);
                } else if (e.key === "Escape") setOpen(false);
              }}
              className="h-[56px] min-w-0 flex-1 border-0 bg-transparent font-sans text-base outline-none"
            />
            {open && (
              <ul
                id={listId}
                role="listbox"
                aria-label="Members"
                className="absolute top-full right-0 left-0 z-20 m-0 max-h-[360px] list-none overflow-y-auto rounded-b-[14px] border border-card-line bg-white p-1.5 shadow-[0_16px_40px_rgba(29,51,85,0.14)]"
              >
                {matches.length === 0 ? (
                  <li className="px-3 py-3 text-sm text-[#5e6676]">No member matches “{text}”.</li>
                ) : (
                  matches.map((p, i) => (
                    <li
                      key={p.id}
                      id={`${listId}-${p.id}`}
                      role="option"
                      aria-selected={i === active}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => choose(p)}
                      onMouseEnter={() => setActive(i)}
                      className={`flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 ${i === active ? "bg-[#eef3fd]" : ""}`}
                    >
                      <Avatar p={p} />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[15px] font-bold">{p.name}</span>
                        <span className="truncate text-[13px] text-[#5e6676]">{p.detail}</span>
                      </span>
                    </li>
                  ))
                )}
              </ul>
            )}
          </>
        )}
      </div>
      <label htmlFor={`${listId}-body`} className="sr-only">
        Message
      </label>
      <textarea
        ref={body}
        id={`${listId}-body`}
        name="body"
        rows={9}
        required
        maxLength={5000}
        defaultValue={state.body}
        placeholder={to ? `Write to ${to.name.split(" ")[0]}…` : "Write your message…"}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
        }}
        className={`${textareaClass} rounded-none border-0 px-4 py-4 md:px-5 focus:ring-0`}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 md:px-5">
        <span role={state.error ? "alert" : undefined} className={`text-sm ${state.error ? "font-semibold text-[#b42318]" : "text-[#5e6676]"}`}>
          {state.error ?? (to ? `${to.name.split(" ")[0]} gets an email about it.` : "Choose who it’s to.")}
        </span>
        <button
          type="submit"
          disabled={pending || !to}
          className="inline-flex min-h-12 cursor-pointer items-center rounded-xl border-0 bg-blue px-7 font-sans text-base font-bold text-white hover:bg-navy disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
    </form>
  );
}
