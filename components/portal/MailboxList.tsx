"use client";

import Link from "next/link";
import { useState } from "react";
import { updateMailbox } from "@/app/portal/messages/actions";
import type { MailItem } from "@/lib/mailbox";

const tool =
  "inline-flex min-h-10 cursor-pointer items-center rounded-[10px] border border-[#d5ddec] bg-white px-3 font-sans text-sm font-semibold text-ink hover:border-navy disabled:cursor-not-allowed disabled:opacity-45";

function when(at: string) {
  const d = new Date(at);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return d.toLocaleDateString("en-US", d.getFullYear() === now.getFullYear() ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

// One page of the inbox. Tick rows, then use the toolbar; every row opens
// the message.
export function MailboxList({ items, box, back }: { items: MailItem[]; box: "inbox" | "archived"; back: string }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const key = (x: MailItem) => `${x.kind}:${x.id}`;
  const all = items.length > 0 && picked.size === items.length;
  const toggle = (k: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const none = picked.size === 0;

  return (
    <form action={updateMailbox} className="flex flex-col">
      <input type="hidden" name="back" value={back} />
      <div className="sticky top-0 z-10 flex items-center gap-2 overflow-x-auto border-b border-line bg-white px-3 py-2.5 whitespace-nowrap md:px-4">
        <label className="mr-1 flex min-h-10 cursor-pointer items-center gap-2 pr-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={all}
            onChange={() => setPicked(all ? new Set() : new Set(items.map(key)))}
            className="size-[18px] accent-navy"
          />
          <span className={none ? "sr-only" : ""}>{none ? "Select all" : `${picked.size} selected`}</span>
        </label>
        <button type="submit" name="action" value={box === "archived" ? "unarchive" : "archive"} disabled={none} className={tool}>
          {box === "archived" ? "Move to inbox" : "Archive"}
        </button>
        <button type="submit" name="action" value="read" disabled={none} className={tool}>
          Mark read
        </button>
        <button type="submit" name="action" value="unread" disabled={none} className={tool}>
          Mark unread
        </button>
        <button
          type="submit"
          name="action"
          value="delete"
          disabled={none}
          className={`${tool} text-[#b42318]`}
          onClick={(e) => {
            if (!confirm(`Delete ${picked.size === 1 ? "this message" : `these ${picked.size} messages`}? This can’t be undone.`)) e.preventDefault();
          }}
        >
          Delete
        </button>
      </div>
      <ul className="m-0 list-none p-0">
        {items.map((x) => {
          const k = key(x);
          const on = picked.has(k);
          return (
            <li
              key={k}
              className={`flex items-center gap-1 border-b border-[#edf0f5] last:border-b-0 ${on ? "bg-[#eef3fd]" : x.unread ? "bg-white" : "bg-[#fafbfd]"}`}
            >
              <label className="flex min-h-[64px] cursor-pointer items-center self-stretch pr-1 pl-3 md:pl-4">
                <input
                  type="checkbox"
                  name={x.kind === "conversation" ? "c" : "i"}
                  value={x.id}
                  checked={on}
                  onChange={() => toggle(k)}
                  className="size-[18px] accent-navy"
                />
                <span className="sr-only">Select message from {x.name}</span>
              </label>
              <Link
                href={x.href}
                prefetch={false}
                className="flex min-w-0 flex-1 items-center gap-3 py-3 pr-3 text-ink no-underline hover:text-ink md:pr-4"
              >
                {x.photo ? (
                  <img
                    src={x.photo}
                    alt=""
                    width={40}
                    height={40}
                    loading="lazy"
                    className="size-10 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${
                      x.kind === "inquiry" ? "bg-[#fff1d6] text-[#7a4700]" : "bg-[#eef2fb] text-navy"
                    }`}
                  >
                    {initialsOf(x.name)}
                  </span>
                )}
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex min-w-0 items-center gap-2">
                    {x.unread && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-blue" />}
                    <span className={`truncate text-[15px] ${x.unread ? "font-extrabold" : "font-semibold"}`}>{x.name}</span>
                    {x.kind === "inquiry" && (
                      <span className="shrink-0 rounded-full bg-[#fff1d6] px-2 py-0.5 text-[11px] font-bold text-[#7a4700]">
                        Website form
                      </span>
                    )}
                    {x.unread && <span className="sr-only">(unread)</span>}
                  </span>
                  <span className={`truncate text-sm ${x.unread ? "text-ink" : "text-[#5e6676]"}`}>
                    {x.fromMe ? "You: " : ""}
                    {x.snippet}
                  </span>
                </span>
                <span className={`shrink-0 text-xs ${x.unread ? "font-bold text-ink" : "text-[#5e6676]"}`}>{when(x.at)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </form>
  );
}
